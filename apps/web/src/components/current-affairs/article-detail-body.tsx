import { Newspaper } from "lucide-react";
import type { CurrentAffairsArticle } from "@/types/content";

interface ArticleDetailBodyProps {
  article: CurrentAffairsArticle;
}

export function ArticleDetailBody({ article }: ArticleDetailBodyProps) {
  return (
    <div className="space-y-10">
      <div className="flex aspect-[16/9] flex-col items-center justify-center border border-kardashev-black/15 bg-kardashev-white p-6 text-center">
        <Newspaper
          className="h-10 w-10 text-kardashev-black/25"
          aria-hidden="true"
        />
        <p className="mt-3 text-xs uppercase tracking-wider text-[#595959]">
          Featured article visual placeholder — {article.category}
        </p>
      </div>

      <p className="border-l-2 border-kardashev-black pl-5 font-serif text-xl leading-relaxed text-kardashev-black">
        {article.introduction}
      </p>

      <div className="space-y-8">
        {article.sections.map((section) => (
          <section key={section.heading} className="space-y-3">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black">
              {section.heading}
            </h2>
            {section.paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className="text-base leading-relaxed text-[#595959]"
              >
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>

      {article.importantFacts && article.importantFacts.length > 0 && (
        <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
          <h2 className="font-display text-lg font-semibold text-kardashev-black">
            Important Facts
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#595959]">
            {article.importantFacts.map((fact) => (
              <li key={fact}>• {fact}</li>
            ))}
          </ul>
        </section>
      )}

      {article.whyItMatters && (
        <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
          <h2 className="font-display text-lg font-semibold text-kardashev-black">
            Why It Matters for UPSC / State PCS
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#595959]">
            {article.whyItMatters}
          </p>
        </section>
      )}

      {(article.prelimsRelevance || article.mainsPerspective) && (
        <div className="grid gap-6 md:grid-cols-2">
          {article.prelimsRelevance && article.prelimsRelevance.length > 0 && (
            <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
              <h2 className="font-display text-lg font-semibold text-kardashev-black">
                Prelims Relevance
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#595959]">
                {article.prelimsRelevance.map((point) => (
                  <li key={point}>• {point}</li>
                ))}
              </ul>
            </section>
          )}

          {article.mainsPerspective && (
            <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
              <h2 className="font-display text-lg font-semibold text-kardashev-black">
                Mains Perspective
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#595959]">
                {article.mainsPerspective}
              </p>
            </section>
          )}
        </div>
      )}

      {article.syllabusTopics && article.syllabusTopics.length > 0 && (
        <section className="border-t border-kardashev-black/10 pt-6">
          <h2 className="text-xs font-medium uppercase tracking-widest text-[#595959]">
            Relevant Syllabus Topics
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {article.syllabusTopics.map((topic) => (
              <span
                key={topic}
                className="border border-kardashev-black/15 bg-kardashev-white px-3 py-1 text-xs font-medium text-kardashev-black"
              >
                {topic}
              </span>
            ))}
          </div>
        </section>
      )}

      {article.practiceQuestion && (
        <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
          <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
            Illustrative Practice Question
          </p>
          <p className="mt-3 font-medium text-kardashev-black">
            {article.practiceQuestion.prompt}
          </p>
          <ol className="mt-3 list-inside list-[upper-alpha] space-y-1.5 text-sm text-[#595959]">
            {article.practiceQuestion.options.map((option) => (
              <li key={option}>{option}</li>
            ))}
          </ol>
          <details className="mt-4 border-t border-kardashev-black/10 pt-3 text-sm">
            <summary className="cursor-pointer font-medium text-kardashev-black">
              View illustrative answer note
            </summary>
            <p className="mt-2 text-[#595959]">
              {article.practiceQuestion.answerNote}
            </p>
          </details>
        </section>
      )}
    </div>
  );
}
