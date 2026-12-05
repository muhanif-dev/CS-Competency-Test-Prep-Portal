import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { get } from 'node:http'
import { after, before, test } from 'node:test'
import { preview } from 'vite'
import { competencies } from '../src/data/competencies.js'
import { studyGuides } from '../src/data/studyGuides.js'
import { aiQuizUrl, appPages, publicPages, SITE_ORIGIN } from '../src/seo/routes.js'

let server
let origin

before(async () => {
  server = (await preview({
    preview: { host: '127.0.0.1', port: 0, allowedHosts: ['www.testprephub.online'] },
  })).httpServer
  origin = `http://127.0.0.1:${server.address().port}`
})

after(() => {
  server?.closeAllConnections()
  server?.close()
})

async function html(path, expectedStatus = 200) {
  const response = await fetch(origin + path, { redirect: 'manual' })
  assert.equal(response.status, expectedStatus, path)
  assert.match(response.headers.get('content-type'), /^text\/html/)
  return (await response.text()).replaceAll('<!-- -->', '')
}

function siteTags(body, element) {
  return [...body.matchAll(new RegExp(`<${element} data-site-seo[^>]*>`, 'g'))].map(([tag]) => tag)
}

test('1–2. Sitemap lists only public URLs and robots points to valid XML', async () => {
  const sitemap = await fetch(origin + '/sitemap.xml')
  const robots = await fetch(origin + '/robots.txt')
  assert.equal(sitemap.status, 200)
  assert.match(sitemap.headers.get('content-type'), /xml/)
  const xml = await sitemap.text()
  assert.match(xml, /^<\?xml/)
  assert.deepEqual([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url), Object.keys(publicPages).map(path => SITE_ORIGIN + path))
  assert.equal(robots.status, 200)
  assert.match(robots.headers.get('content-type'), /text\/plain/)
  assert.match(await robots.text(), /^User-agent: \*\nAllow: \/\nSitemap: https:\/\/testprephub\.online\/sitemap\.xml\n$/)
})

test('3–5, 9, 22, 26. Public HTML has content, unique metadata, a canonical and valid share tags', async () => {
  const titles = new Set()
  const descriptions = new Set()
  for (const path of Object.keys(publicPages)) {
    const body = await html(path)
    assert.match(body, /<div id="root" data-prerender-path="[^"]+">.+<main[\s>]/s, path)
    assert.equal([...body.matchAll(/<h1[\s>]/g)].length, 1, path)
    titles.add(body.match(/<title data-site-seo>([^<]+)<\/title>/)?.[1])
    descriptions.add(siteTags(body, 'meta').find(tag => tag.includes('name="description"')))
    assert.deepEqual(siteTags(body, 'link'), [`<link data-site-seo rel="canonical" href="${SITE_ORIGIN}${path}">`])
    assert.doesNotMatch(body, /name="robots"/)
    assert.match(body, /property="og:title"/)
    assert.match(body, /property="og:description"/)
    assert.match(body, /property="og:image" content="https:\/\/testprephub\.online\/social-preview\.png"/)
    assert.match(body, /name="twitter:card" content="summary_large_image"/)
  }
  assert.equal(titles.size, Object.keys(publicPages).length)
  assert.equal(descriptions.size, Object.keys(publicPages).length)
  assert(!titles.has(undefined))
  assert(!descriptions.has(undefined))
  assert.match(await html('/projects'), /<title data-site-seo>CodeMinds Team Projects/)
  const image = await fetch(origin + '/social-preview.png')
  assert.equal(image.status, 200)
  const png = Buffer.from(await image.arrayBuffer())
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630])
})

test('6–8. Missing URLs return 404 and duplicate hosts, paths, casing and suffixes redirect', async () => {
  for (const path of ['/missing-seo-page', '/competencies/missing-subject', '/competencies/all', '/404']) {
    const body = await html(path, 404)
    assert.match(body, /Page Not Found/)
    assert.match(body, /name="robots" content="noindex"/)
  }
  for (const [url, location] of [
    ['/index.html', '/'], ['/ABOUT?ref=direct', '/about?ref=direct'], ['/about/', '/about'],
    ['/Competencies/Databases.html', '/competencies/databases'],
  ]) {
    const response = await fetch(origin + url, { redirect: 'manual' })
    assert.equal(response.status, 301, url)
    assert.equal(response.headers.get('location'), location)
  }
  const duplicateHost = await new Promise((resolve, reject) => {
    get(origin + '/about', { headers: { Host: 'www.testprephub.online' } }, response => {
      response.resume()
      resolve(response)
    }).on('error', reject)
  })
  assert.equal(duplicateHost.statusCode, 301)
  assert.equal(duplicateHost.headers.location, SITE_ORIGIN + '/about')
  const apache = await readFile('dist/.htaccess', 'utf8')
  assert(apache.includes('ErrorDocument 404 /404.html'))
  assert(apache.includes(String.raw`RewriteRule ^competencies/databases(?:\.html)?/?$ /competencies/databases [R=301,L,NC]`))
  assert(apache.includes([
    String.raw`RewriteCond %{THE_REQUEST} \s/teacher-quiz(?:\.html)?/?(?:[?\s]) [NC]`,
    String.raw`RewriteCond %{THE_REQUEST} !\s/teacher-quiz(?:[?\s])`,
    String.raw`RewriteRule ^teacher-quiz(?:\.html)?/?$ /teacher-quiz [R=301,L,NC]`,
  ].join('\n')))
  assert(apache.includes('RewriteRule ^teacher-quiz/[^/]+/?$ teacher-quiz.html [L,NC]'))
})

test('10, 16, 20. Account, attempts and leaderboard use noindex and mock variants have one public guide', async () => {
  const configurations = [20, 50, 100].map(count => `/practice/setup?competency=all&count=${count}`)
  const titles = new Set()
  for (const path of [...Object.keys(appPages), '/teacher-quiz/example-code', ...configurations]) {
    const body = await html(path)
    assert.match(body, /name="robots" content="noindex"/)
    assert.doesNotMatch(body, /rel="canonical"/)
    if (Object.hasOwn(appPages, path)) titles.add(body.match(/<title data-site-seo>([^<]+)<\/title>/)?.[1])
  }
  assert.equal(titles.size, Object.keys(appPages).length)
  const mock = await html('/mock-test')
  assert.match(mock, /rel="canonical" href="https:\/\/testprephub\.online\/mock-test"/)
  assert.match(mock, />20 Questions</)
  assert.match(mock, />50 Questions</)
  assert.match(mock, />100 Questions</)
})

test('11–15, 21, 24. Home, directory and all subject guides expose study content and usable topic links', async () => {
  const home = await html('/')
  const directory = await html('/competencies')
  assert.match(directory, /Competency Areas/)
  for (const subject of competencies) {
    const path = `/competencies/${subject.id}`
    assert(home.includes(`href="${path}"`))
    assert(directory.includes(`href="${path}"`))
    for (const topic of subject.topics.slice(0, 3)) {
      const href = aiQuizUrl(subject.id, topic.id).replace('&', '&amp;')
      assert(home.includes(`href="${href}"`), `Missing prerendered home topic link: ${subject.id}/${topic.id}`)
    }
    const guide = await html(path)
    assert.match(guide, /Worked Example/)
    assert.match(guide, /aria-label="Breadcrumb"/)
    assert.match(guide, /"@type":"BreadcrumbList"/)
    assert.match(guide, /HEC NSCT 2026 competency areas/)
    assert.match(guide, /dateTime="2026-12-02"/i)
    assert.equal([...guide.matchAll(/Show answer and explanation/g)].length, 2, path)
    for (const question of studyGuides[subject.id].questions) {
      assert.equal(new Set(question.options).size, 4)
      assert(question.options[question.answer] && question.explanation.length > 40)
    }
    for (const topic of subject.topics) {
      assert(guide.includes(aiQuizUrl(subject.id, topic.id).replace('&', '&amp;')), topic.id)
    }
  }
})

test('17–19, 23, 25. Quiz and teacher guides include key instructions and home publishes WebSite schema', async () => {
  assert.match(await html('/'), /"@type":"WebSite","name":"TestPrepHub"/)
  const mock = await html('/mock-test')
  for (const phrase of ['self-paced', 'Subjects and Reference Weightages', 'Sample MCQs with Answers']) assert(mock.includes(phrase))
  const ai = await html('/quiz/setup?competency=databases&topic=advanced-sql')
  assert.match(ai, /rel="canonical" href="https:\/\/testprephub\.online\/quiz\/setup"/)
  assert.match(ai, /Sign in or create a student account/)
  assert.match(ai, /Example Practice Question/)
  const live = await html('/live-quiz')
  assert.match(live, /Before You Start/)
  assert.match(live, /seconds per question/)
  assert.match(live, /subject sample questions/)
  const teacher = await html('/teacher/request')
  assert.match(teacher, /Who Can Apply/)
  assert.match(teacher, /administrator verifies the request/)
  assert.match(teacher, /share the quiz link/)
})

test('27–29. Initial assets skip admin code and remote fonts, use a small logo and include homepage content', async () => {
  const home = await html('/')
  const scriptPath = home.match(/<script type="module" crossorigin src="([^"]+)"/)?.[1]
  const cssPath = home.match(/<link rel="stylesheet" crossorigin href="([^"]+)"/)?.[1]
  assert(scriptPath && cssPath)
  const script = await (await fetch(origin + scriptPath)).text()
  assert(Buffer.byteLength(script) < 400_000)
  assert.doesNotMatch(script, /No Teacher Requests Yet|Delete All Live Quiz Attempts/)
  const css = await (await fetch(origin + cssPath)).text()
  assert.doesNotMatch(css, /fonts\.googleapis\.com/)
  const logoTag = home.match(/<img[^>]+src="\/header-logo\.png"[^>]*>/)?.[0]
  assert(logoTag?.includes('width="32"') && logoTag.includes('height="32"'))
  assert.match(home, /<h1 id="home-title">CS Competency Test Prep<\/h1>/)
  const logoResponse = await fetch(origin + '/header-logo.png')
  const logo = Buffer.from(await logoResponse.arrayBuffer())
  assert.equal(logoResponse.status, 200)
  assert(logo.length < 10_000)
  assert.deepEqual([logo.readUInt32BE(16), logo.readUInt32BE(20)], [64, 64])
})
