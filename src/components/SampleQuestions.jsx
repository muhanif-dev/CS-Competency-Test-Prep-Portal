export default function SampleQuestions({ title = 'Sample MCQs with Answers', questions }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-4 text-xl font-bold text-ulm-dark">{title}</h2>
      <ol className="grid gap-4">
        {questions.map(({ prompt, options, answer, explanation }) => (
          <li key={prompt} className="rounded-xl border border-ulm-lavender bg-white p-4 sm:p-5">
            <h3 className="font-semibold text-ulm-dark">{prompt}</h3>
            <ol type="A" className="mt-2 list-[upper-alpha] space-y-1 pl-5 text-sm text-gray-700">
              {options.map(option => <li key={option}>{option}</li>)}
            </ol>
            <details className="mt-4 rounded-lg bg-ulm-lavender/40 p-3 text-sm text-gray-700">
              <summary className="cursor-pointer font-semibold text-ulm-purple">Show answer and explanation</summary>
              <p className="mt-2"><strong className="text-ulm-dark">Answer {String.fromCharCode(65 + answer)}. {options[answer]}</strong></p>
              <p className="mt-1">{explanation}</p>
            </details>
          </li>
        ))}
      </ol>
    </section>
  )
}
