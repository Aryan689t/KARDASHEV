import type { Metadata } from "next";
import Link from "next/link";
import { ResourceCard } from "@/components/cards/resource-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ResourceFilters } from "@/components/resources/resource-filters";
import {
  listPublicResourceCategories,
  listPublishedResources,
} from "@/services/resources.service";
import type { ArticleCategoryDto } from "@/types/articles";
import type { ResourcePreview } from "@/types/content";
import type { ResourceFileType } from "@/types/resources";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Study Resources",
  description:
    "Curated study materials, PDFs, and reference links organized by subject for UPSC CSE and State PCS preparation.",
};

interface StudyResourcesPageProps {
  searchParams: Promise<{
    category?: string;
    fileType?: string;
    q?: string;
    page?: string;
  }>;
}

const PAGE_SIZE = 9;

function isSafeHttpUrl(url: string): boolean {
  return url.startsWith("https://") || url.startsWith("http://");
}

function buildPageUrl(params: {
  category?: string;
  fileType?: ResourceFileType;
  q?: string;
  page: number;
}) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.fileType) sp.set("fileType", params.fileType);
  if (params.q) sp.set("q", params.q);
  if (params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/study-resources?${qs}` : "/study-resources";
}

export default async function StudyResourcesPage({
  searchParams,
}: StudyResourcesPageProps) {
  const resolved = await searchParams;
  const activeCategorySlug = resolved.category?.trim() || undefined;
  const activeType: ResourceFileType | undefined =
    resolved.fileType === "application/pdf" ||
    resolved.fileType === "text/uri-list"
      ? resolved.fileType
      : undefined;
  const activeQuery = resolved.q?.trim() || undefined;
  const parsedPage = Number(resolved.page ?? "1");
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage >= 1
      ? Math.floor(parsedPage)
      : 1;

  let categories: ArticleCategoryDto[] = [];
  let cards: ResourcePreview[] = [];
  let totalPages = 1;
  let backendUnavailable = false;

  try {
    const [catRes, resourceRes] = await Promise.all([
      listPublicResourceCategories(),
      listPublishedResources({
        page: currentPage,
        limit: PAGE_SIZE,
        category: activeCategorySlug,
        fileType: activeType,
        q: activeQuery,
        sort: "latest",
      }),
    ]);

    categories = catRes;
    totalPages = resourceRes.pagination.totalPages;
    cards = resourceRes.items.map((item) => {
      const targetUrl = item.downloadUrl ?? item.filePath;
      return {
        slug: item.slug,
        title: item.title,
        subject: item.categories[0]?.category.name ?? "Study Resource",
        description: item.description ?? "",
        format: item.fileType === "application/pdf" ? "PDF" : "LINK",
        fileUrl: isSafeHttpUrl(targetUrl) ? targetUrl : undefined,
      };
    });
  } catch {
    backendUnavailable = true;
  }

  return (
    <section className="bg-kardashev-offwhite">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Study Resources" },
          ]}
        />

        <div className="mt-8 max-w-3xl">
          <p className="font-serif text-lg italic text-[#595959]">
            Notes, Guides &amp; Reference Material
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
            Study Resources
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#595959] sm:text-lg">
            Subject-wise PDFs, revision sheets, and curated reference material
            for UPSC CSE and State PCS preparation.
          </p>
        </div>

        <div className="mt-8">
          <ResourceFilters
            categories={categories}
            activeCategorySlug={activeCategorySlug}
            activeType={activeType}
            activeQuery={activeQuery}
          />
        </div>

        {backendUnavailable ? (
          <div className="mt-12 border border-kardashev-black/15 bg-kardashev-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-kardashev-black">
              Unable to load Study Resources right now.
            </p>
            <p className="mt-2 text-sm text-[#595959]">
              Please ensure the backend API service is running and try again.
            </p>
          </div>
        ) : cards.length === 0 ? (
          <div className="mt-12 border border-kardashev-black/15 bg-kardashev-white p-10 text-center">
            <p className="font-display text-lg font-semibold text-kardashev-black">
              No study resources match your current filter.
            </p>
            <p className="mt-2 text-sm text-[#595959]">
              Try clearing your search or selecting another category or resource
              type.
            </p>
            {(activeCategorySlug || activeType || activeQuery) && (
              <Link
                href="/study-resources"
                className="mt-6 inline-block border border-kardashev-black px-4 py-2 text-sm font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
              >
                Reset filters
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((resource) => (
                <ResourceCard key={resource.slug} resource={resource} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-12 flex items-center justify-between border-t border-kardashev-black/10 pt-6 text-sm"
              >
                {currentPage > 1 ? (
                  <Link
                    href={buildPageUrl({
                      category: activeCategorySlug,
                      fileType: activeType,
                      q: activeQuery,
                      page: currentPage - 1,
                    })}
                    className="border border-kardashev-black/20 bg-kardashev-white px-4 py-2 font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
                  >
                    Previous
                  </Link>
                ) : (
                  <span className="border border-kardashev-black/10 px-4 py-2 text-[#595959]">
                    Previous
                  </span>
                )}

                <span className="text-xs text-[#595959]">
                  Page {currentPage} of {totalPages}
                </span>

                {currentPage < totalPages ? (
                  <Link
                    href={buildPageUrl({
                      category: activeCategorySlug,
                      fileType: activeType,
                      q: activeQuery,
                      page: currentPage + 1,
                    })}
                    className="border border-kardashev-black/20 bg-kardashev-white px-4 py-2 font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
                  >
                    Next
                  </Link>
                ) : (
                  <span className="border border-kardashev-black/10 px-4 py-2 text-[#595959]">
                    Next
                  </span>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}
