import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useGetNaverNews } from '../../hooks/useGetNaverNews'
import { analyzeKeywordRanking } from './topTenRanking'

const TopTenPage = () => {
  const news = useGetNaverNews()
  const { sampleCount, articleCount, rankings } = useMemo(
    () => analyzeKeywordRanking(news.data?.items), [news.data?.items],
  )
  const { isPending, isError, isFetching } = news
  const hasSample = Array.isArray(news.data?.items)
  const failed = isError || (!isPending && !hasSample)
  const updatedAt = news.dataUpdatedAt
    ? new Date(news.dataUpdatedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }) : ''

  return (
    <main className="px-5 py-8 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-blue-700">뉴스 표본 키워드 분석</p>
            <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">이슈 TOP10</h1>
          </div>
          {hasSample && updatedAt && <p className="text-xs text-gray-500">뉴스 수집 {updatedAt} (한국 시간)</p>}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-gray-600">
          ‘뉴스’ 검색의 최신 최대 100개 표본에서 주요 키워드를 찾습니다.
          네이버 공식 실시간 인기검색어 순위가 아닙니다.
        </p>
        {failed && !hasSample ? (
          <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-5">
            <p className="text-sm text-red-800">
              뉴스를 불러오지 못했습니다.
            </p>
            <button type="button" onClick={() => news.refetch()}
              disabled={isFetching}
              className="mt-3 rounded border border-red-300 bg-white px-4 py-2 text-sm text-red-800 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50">
              {isFetching ? '다시 시도 중' : '다시 시도'}
            </button>
          </div>
        ) : isPending ? (
          <p role="status" className="mt-6 rounded-lg bg-gray-50 p-6 text-gray-600">
            뉴스를 불러오는 중입니다.
          </p>
        ) : (
          <>
            <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p role="status" className="text-sm text-gray-700">
                  수집 <strong>{sampleCount}개</strong> · 분석 <strong>{articleCount}개</strong>
                </p>
                <button type="button" onClick={() => news.refetch()} disabled={isFetching}
                  className="rounded border border-blue-200 bg-white px-3 py-2 text-sm text-blue-800 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60">
                  {isFetching ? '갱신 중…' : failed ? '다시 시도' : '뉴스 갱신'}
                </button>
              </div>
              {failed && <p role="alert" className="mt-2 text-sm text-red-800">뉴스 갱신에 실패했습니다. 마지막으로 수집한 순위를 표시합니다.</p>}
              <details className="mt-3 text-sm text-gray-600">
                <summary className="w-fit cursor-pointer rounded text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2">점수와 분석 기준</summary>
                <p className="mt-2 leading-relaxed">
                  중복 기사와 빈 기사를 제외하고, 날짜·출처·일반 표현을 걸러냅니다. 기사당 제목 2점, 요약 1점을 합산하며
                  각 영역의 반복 단어는 한 번만 계산합니다. 등장 기사 수는 기사당 한 번 집계합니다.
                  동점은 기사 수가 많은 순, 키워드 문자 순입니다.
                </p>
              </details>
            </div>
            {rankings.length === 0 ? (
              <p role="status" className="mt-6 rounded-lg border border-gray-200 p-6 text-gray-600">
                {articleCount === 0 ? '분석할 뉴스가 없습니다.' : '추출 기준에 맞는 키워드가 없습니다.'}
              </p>
            ) : (
              <>
                <p className="mt-6 text-sm text-gray-600">키워드를 선택하면 관련 뉴스를 볼 수 있습니다.</p>
                {rankings.length < 10 && (
                  <p role="status" className="mt-2 text-sm text-gray-500">분석 가능한 키워드 {rankings.length}개를 표시합니다.</p>
                )}
                <ol className="mt-3 space-y-3" aria-label="이슈 키워드 순위">
                  {rankings.map(({ rank, keyword, articleCount: count, score }) => (
                    <li key={keyword}>
                      <Link to={`/related?${new URLSearchParams({ keyword })}`}
                        aria-label={`${rank}위 ${keyword}, ${count}개 기사, ${score}점, 관련 뉴스 보기`}
                        className="group flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 transition-colors hover:border-blue-600 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 sm:gap-5 sm:p-5">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-bold ${rank <= 3 ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}>{rank}</span>
                        <span className="min-w-0 flex-1 break-words font-semibold text-gray-900 sm:text-lg">{keyword}</span>
                        <span className="shrink-0 text-right text-sm text-gray-600">
                          <span className="block font-semibold text-gray-800">{count}개 기사</span>
                          <span className="mt-1 block">{score}점</span>
                        </span>
                        <span aria-hidden="true" className="shrink-0 text-blue-600"><span className="hidden text-sm sm:inline">관련 뉴스 </span>→</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </>
        )}
      </div>
    </main>
  )
}

export default TopTenPage
