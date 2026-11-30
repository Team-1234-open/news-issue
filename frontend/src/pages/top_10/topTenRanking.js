const STOP_WORDS = new Set([
  '기자', '뉴스', '관련', '대한', '위한', '통해', '대해', '이번', '지난',
  '오늘', '내일', '어제', '올해', '내년', '지난해', '현재', '이날', '이달', '지난달', '지난주', '이번주', '다음주',
  '오전', '오후', '시각', '사진', '제공', '자료', '무단', '전재', '재배포', '금지',
  '연합뉴스', '뉴시스', '뉴스1', '속보', '단독', '종합', '보도', '특파원', '통신원',
  '대표', '대표이사', '회장', '사장', '위원장', '관계자', '담당자', '경우', '열린',
  '그리고', '그러나', '하지만', '또한', '위해', '이후', '최근', '가운데', '함께',
  '밝혔다', '말했다', '설명했다', '발표했다', '공개했다', '논의했다', '유지했다',
  '시작했다', '개최했다', '나섰다', '있다', '있는', '한다', '했다', '됐다', '된다',
  '따르면', '것으로', 'the', 'and', 'for', 'with', 'from', 'this', 'that', 'are', 'was',
  'news', 'https', 'http', 'www',
])
const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  middot: '·', hellip: '…', ndash: '–', mdash: '—',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
}
const DATE_WORD = /^(?:\d+(?:년|월|일자|일|시|분|초|개월))+(?:(?:부터|까지|에는|에도|에|은|는|의|경)(?:는|도)?)?$/
const LONG_PARTICLES = [
  '들에게서', '들에서는', '으로부터', '에서부터', '에게서', '에서는', '으로는',
  '이라는', '이라고', '까지는', '부터는', '들에게', '들은', '들이', '들을',
  '에게', '에서', '으로', '와의', '과의', '에는', '에도', '까지', '부터', '처럼', '보다',
]
const SHORT_PARTICLES = ['은', '는', '이', '가', '을', '를', '의', '에', '와', '과', '도', '로']
const MARKUP = /<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<!--[^]*?-->|<\/?[a-z][^>]*>/gi
const TOKENS = /[가-힣a-z0-9]+(?:-[가-힣a-z0-9]+)*/g

export const toPlainText = (value) => {
  if (typeof value !== 'string') return ''
  let text = value.replace(/<\/?b\s*>/gi, '').replace(MARKUP, ' ')
  // 이중 인코딩도 두 번까지만 풀어 과도한 반복을 피한다.
  for (let pass = 0; pass < 2; pass += 1) {
    text = text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (_, entity) => {
      if (!entity.startsWith('#')) {
        const name = entity.toLowerCase()
        return Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : ' '
      }
      const hex = entity[1].toLowerCase() === 'x'
      const code = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10)
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
        ? String.fromCodePoint(code) : ' '
    })
  }
  return text.replace(/<\/?b\s*>/gi, '').replace(MARKUP, ' ')
    .normalize('NFKC').replace(/[\u200b-\u200d\ufeff]/g, '').replace(/\s+/g, ' ').trim()
}

const cleanAnalysisText = (text) => text
  .replace(/^\s*(?:\[(?:포토|영상|사진|화보)\]|(?:포토|영상|사진|화보)\s*[:=])\s*/g, ' ')
  .replace(/[[【(][^\]】)]*(?:=\s*[가-힣a-z0-9]+|연합뉴스|뉴시스|뉴스1|(?:기자|특파원|통신원))\s*[\]】)]/gi, ' ')
  .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, ' ')
  .replace(/https?:\/\/\S+/gi, ' ')
  .replace(/(?:^|[\s=,:])[가-힣]{2,4}\s+(?:기자|특파원|통신원)(?=\s*[=,:.)]|\s*$|\s+보도(?:\s|[.]|$))/g, ' ')
  .replace(/\b\d{1,2}:\d{2}(?::\d{2})?(?:부터|까지|에는|경|에|은|는)?(?![\d가-힣])/g, ' ')
  .replace(/[^가-힣a-z0-9\s-]/gi, ' ')
  .replace(/\s+/g, ' ').trim()

const stripParticle = (token) => {
  for (const suffix of LONG_PARTICLES) {
    if (token.endsWith(suffix) && token.length - suffix.length >= 2) {
      return token.slice(0, -suffix.length)
    }
  }
  for (const suffix of SHORT_PARTICLES) {
    if (!token.endsWith(suffix) || token.length < 3) continue
    const stem = token.slice(0, -1)
    const last = stem.charCodeAt(stem.length - 1)
    const jong = last >= 0xac00 && last <= 0xd7a3 ? (last - 0xac00) % 28 : null
    // 고유명사 끝과 구별하기 어려운 조사는 보수적으로 남긴다.
    if (/^[가-힣]+$/u.test(stem) && !STOP_WORDS.has(stem) &&
      (['의', '도', '로'].includes(suffix) || (['이', '가'].includes(suffix) && stem.length < 3))) continue
    if (jong !== null) {
      if (['은', '이', '을', '과'].includes(suffix) && jong === 0) continue
      if (['는', '가', '를', '와'].includes(suffix) && jong !== 0) continue
      if (suffix === '로' && jong !== 0 && jong !== 8) continue
    }
    return stem
  }
  return token
}

const tokenize = (text) => {
  const tokens = text.toLowerCase().match(TOKENS) ?? []
  const keywords = new Set()
  for (const token of tokens) {
    if (STOP_WORDS.has(token) || DATE_WORD.test(token) || /^[\d-]+$/.test(token)) continue
    const word = stripParticle(token)
    if (word.length >= 2 && !STOP_WORDS.has(word) && !DATE_WORD.test(word) && !/^\d+$/.test(word)) {
      keywords.add(word)
    }
  }
  return keywords
}

// 기존 동기식 인터페이스와 기사당 제목 2점·요약 1점을 유지한다.
export const analyzeKeywordRanking = (items) => {
  const sample = Array.isArray(items) ? items.slice(0, 100) : []
  const duplicateKeys = new Map()
  const articles = []
  const keywords = new Map()
  let articleCount = 0
  for (const item of sample) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const title = toPlainText(item.title)
    const description = toPlainText(item.description)
    const cleanTitle = cleanAnalysisText(title)
    const cleanDescription = cleanAnalysisText(description)
    const titleKey = cleanTitle.toLowerCase().match(TOKENS)?.join(' ')
    const descriptionKey = titleKey ? null : cleanDescription.toLowerCase().match(TOKENS)?.join(' ')
    if (!titleKey && !descriptionKey) continue
    const urls = [item.originallink, item.link]
      .filter((url) => typeof url === 'string' && url.trim())
      .map((url) => url.trim().replace(/#.*$/, '').replace(/\/$/, ''))
    const article = { title: cleanTitle, description: cleanDescription }
    article.group = article
    articles.push(article)
    // URL과 제목이 연결하는 중복을 같은 묶음으로 처리한다.
    const keys = urls.map((url) => `url:${url}`)
    keys.push(titleKey ? `title:${titleKey}` : `description:${descriptionKey}`)
    for (const key of keys) {
      const previous = duplicateKeys.get(key)
      if (previous) getGroup(previous).group = getGroup(article)
      duplicateKeys.set(key, article)
    }
  }
  const counted = new Set()
  articles.sort((a, b) => b.title.length - a.title.length ||
    b.description.length - a.description.length || compareText(a.title, b.title) ||
    compareText(a.description, b.description))
  for (const article of articles) {
    const group = getGroup(article)
    if (counted.has(group)) continue
    counted.add(group)
    articleCount += 1
    const titleTokens = tokenize(article.title)
    const descriptionTokens = tokenize(article.description)
    for (const keyword of new Set([...titleTokens, ...descriptionTokens])) {
      const entry = keywords.get(keyword) ?? { keyword, articleCount: 0, score: 0 }
      entry.articleCount += 1
      entry.score += (titleTokens.has(keyword) ? 2 : 0) + (descriptionTokens.has(keyword) ? 1 : 0)
      keywords.set(keyword, entry)
    }
  }
  const rankings = [...keywords.values()]
    .sort((a, b) => b.score - a.score || b.articleCount - a.articleCount ||
      compareText(a.keyword, b.keyword))
    .slice(0, 10)
    .map((entry, index) => ({ rank: index + 1, ...entry }))
  return { sampleCount: sample.length, articleCount, rankings }
}

const compareText = (a, b) => a < b ? -1 : a > b ? 1 : 0

const getGroup = (article) => {
  while (article.group !== article) article = article.group
  return article
}
