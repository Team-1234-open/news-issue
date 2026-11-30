import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeKeywordRanking, toPlainText } from '../src/pages/top_10/topTenRanking.js'
import { newsFixture } from './fixtures/news.js'
import { analyzeKeywordRanking as analyzeRelated } from '../src/utils/keywordRanking.js'
import { analyzeKeywordRanking as analyzeLegacy } from './fixtures/legacyKeywordRanking.js'
import { qualitySamples, toNewsItems } from './fixtures/qualityNews.js'

const analyze = (items) => analyzeKeywordRanking(items).rankings

test('정상 표본: 기사 수와 제목·요약 가중치', () => {
  const result = analyzeKeywordRanking(newsFixture)
  assert.equal(result.articleCount, 3)
  assert.deepEqual(result.rankings[0], { rank: 1, keyword: 'ai', articleCount: 2, score: 5 })
  assert.equal(result.rankings.find((row) => row.keyword === '반도체').score, 4)
})

test('데이터 0개', () => {
  assert.deepEqual(analyzeKeywordRanking([]), { sampleCount: 0, articleCount: 0, rankings: [] })
})

test('동일 URL 또는 정리된 동일 제목 중복 제거', () => {
  const result = analyzeKeywordRanking([
    { title: '<b>반도체 성장</b>', link: 'https://example.test/a#top' },
    { title: '다른 제목', link: 'https://example.test/a' },
    { title: '반도체 성장!', link: 'https://example.test/b' },
  ])
  assert.equal(result.articleCount, 1)
  assert.equal(result.rankings.find((row) => row.keyword === '반도체').score, 2)
})

test('HTML·문자/숫자 엔티티와 스크립트 정리', () => {
  assert.equal(toPlainText('<b>AI</b>&nbsp;&amp; &#48152;&#xB3C4;체<script>광고</script>'), 'AI & 반도체')
  assert.equal(toPlainText('&#99999999; &unknown; <style>광고</style>'), '')
  assert.equal(toPlainText('&lt;b&gt;반도체&lt;/b&gt;'), '반도체')
})

test('한글 조사·영문 대소문자·숫자 혼합 토큰', () => {
  const rows = analyze([{ title: '반도체는 반도체를 AI ai AI는 GPT4 2026 !' }])
  assert.deepEqual(rows.map((row) => row.keyword).sort(), ['ai', 'gpt4', '반도체'].sort())
})

test('불용어와 한 글자 토큰 제거', () => {
  assert.deepEqual(analyze([{ title: '기자 뉴스 관련 사진 제공 the and 가 123' }]), [])
})

test('같은 기사 내 반복은 영역마다 한 번, 기사 수는 한 번', () => {
  assert.deepEqual(analyze([{ title: 'AI AI ai', description: 'AI ai' }]), [
    { rank: 1, keyword: 'ai', articleCount: 1, score: 3 },
  ])
})

test('TOP10 내림차순 및 순위 연속성', () => {
  const items = Array.from({ length: 15 }, (_, index) => ({ title: `topic${index}`, description: index === 14 ? 'topic14' : '' }))
  const rows = analyze(items)
  assert.equal(rows.length, 10)
  assert.equal(rows[0].keyword, 'topic14')
  assert.deepEqual(rows.map((row) => row.rank), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
})

test('동점은 기사 수 우선, 그다음 문자 순서; 입력 순서와 무관', () => {
  const items = [
    { title: 'alpha beta', description: 'gamma' },
    { title: 'unique', description: 'gamma' },
  ]
  const rows = analyze(items)
  assert.deepEqual(rows.map((row) => row.keyword), ['gamma', 'alpha', 'beta', 'unique'])
  assert.deepEqual(rows, analyze([...items].reverse()))
})

test('null 및 비정상 최상위 입력', () => {
  for (const input of [null, undefined, 123, 'news', {}, { items: [] }]) {
    assert.deepEqual(analyze(input), [])
  }
})

test('비정상 기사와 필드 무시', () => {
  const result = analyzeKeywordRanking([null, false, 3, [], {}, { title: {}, description: 5 }, { description: '반도체' }])
  assert.equal(result.articleCount, 1)
  assert.equal(result.rankings[0].score, 1)
})

test('최대 100개만 사용하고 원본 불변', () => {
  const items = Array.from({ length: 10_000 }, (_, index) => ({ title: `topic${index}` }))
  const original = structuredClone(items)
  const result = analyzeKeywordRanking(items)
  assert.equal(result.sampleCount, 100)
  assert.equal(result.articleCount, 100)
  assert.deepEqual(items, original)
})

test('날짜·시간·출처·일반 표현 제외, 고유명사와 혼합 키워드 유지', () => {
  const result = analyze([{ title: '[서울=연합뉴스] 김기자 기자 = 28일 11월 10시 30분 오전 대표가 열린', description: '서울 삼성전자와 한국은행은 김민수를 AI는 G20 5G 2차전지가' }])
  assert.deepEqual(result.map(({ keyword }) => keyword).sort(),
    ['서울', '삼성전자', '한국은행', '김민수', 'ai', 'g20', '5g', '2차전지'].sort())
})

test('조사와 닮은 고유명사 끝 음절을 보존한다', () => {
  const result = analyze([{ title: '김하늘 서울대학교 경기도 한가람 상하이' }])
  assert.deepEqual(result.map(({ keyword }) => keyword).sort(),
    ['김하늘', '서울대학교', '경기도', '한가람', '상하이'].sort())
})

test('강조 태그로 분리된 기관명과 하이픈 혼합어를 보존한다', () => {
  const rows = analyze([{ title: '<b>과학기술</b>정보통신부는 ＧＰＴ-５가 2026-11-30 09:30에 &lt;script&gt;광고&lt;/script&gt; [스포츠 뉴스]' }])
  assert.deepEqual(rows.map(({ keyword }) => keyword), ['gpt-5', '과학기술정보통신부', '스포츠'])
})

test('제목 앞 사진 분류 표기와 연락처만 제거하고 본문 포토 기술은 보존한다', () => {
  const items = [
    { title: '[포토] 반도체', description: '포토 기술 contact@example.test https://example.test/source' },
    { title: '---' },
  ]
  const result = analyzeKeywordRanking(items)
  assert.equal(result.articleCount, 1)
  assert.deepEqual(result.rankings.map(({ keyword, score }) => [keyword, score]),
    [['반도체', 2], ['기술', 1], ['포토', 1]])
})

test('URL과 제목 중복이 연결되어도 대표 기사와 순위가 입력 순서에 의존하지 않는다', () => {
  const items = [
    { title: '반도체 성장', link: 'https://example.test/a#top' },
    { title: '다른 제목', link: 'https://example.test/a' },
    { title: '반도체 성장!', description: '산업 투자', link: 'https://example.test/b' },
  ]
  const result = analyzeKeywordRanking(items)
  assert.equal(result.articleCount, 1)
  assert.ok(result.rankings.some(({ keyword }) => keyword === '투자'))
  assert.deepEqual(result, analyzeKeywordRanking(items.slice().reverse()))
})

test('서로 다른 제목의 공백 차이만으로 별개 기사를 합치지 않는다', () => {
  assert.equal(analyzeKeywordRanking([{ title: '한국 은행 발표' }, { title: '한국은행 발표' }]).articleCount, 2)
})

test('관련 뉴스의 기존 분석은 중간보고서 정책을 유지한다', () => {
  for (const sample of Object.values(qualitySamples)) {
    const items = toNewsItems(sample)
    assert.deepEqual(analyzeRelated(items), analyzeLegacy(items))
  }
})
