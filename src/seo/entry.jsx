import { prerenderToNodeStream } from 'react-dom/static'
import { StaticRouter } from 'react-router-dom'
import { AppRoutes } from '../App.jsx'

export async function renderPage(path) {
  const { prelude } = await prerenderToNodeStream(
    <StaticRouter location={path}>
      <AppRoutes />
    </StaticRouter>,
    { onError(error) { throw error } },
  )
  let html = ''
  prelude.setEncoding('utf8')
  for await (const chunk of prelude) html += chunk
  return html
}
