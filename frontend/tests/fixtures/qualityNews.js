// 실제 기사를 복제한 데이터가 아닌, 분야별 회귀 검증용 합성 표본이다.
export const qualitySamples = {
  economy: [
    { title: '[서울=연합뉴스] 28일 한국은행 기준금리 동결', description: '김민수 기자 = 한국은행은 기준금리를 유지했다. 이날 대표 관계자가 관련 내용을 설명했다.' },
    { title: '28일 한국은행 통화정책 발표', description: '한국은행 기준금리 동결 이후 금융시장 전망. 이번 경우 대표 의견이 나왔다.' },
    { title: '11월 반도체 수출 확대', description: '삼성전자와 SK하이닉스가 반도체 생산에 투자한다. 오전 열린 행사에서 대표가 발표했다.' },
    { title: '28일 반도체 AI 투자 확대', description: 'AI 반도체 기업의 2차전지 사업 투자. 관련 대표가 이날 설명했다.' },
    { title: 'G20 정상회의 에너지 논의', description: 'G20에서 에너지 전환과 기후변화를 논의했다. 오후 열린 회의다.' },
    { title: '2차전지 수출 증가', description: '2차전지 기업과 반도체 기업의 투자 확대. 11월 관련 발표다.' },
  ],
  societyTechnology: [
    { title: '서울 폭우 피해 복구 지원', description: '서울시가 폭우 피해 지역에 긴급 지원을 시작했다. 박영희 특파원 보도.' },
    { title: '부산 폭우 대피 지원', description: '부산시가 폭우 피해 복구에 나섰다. 지난달 관련 대표가 말했다.' },
    { title: '인공지능 의료 진단 연구', description: '서울대학교 연구팀이 인공지능 의료 진단 결과를 공개했다.' },
    { title: 'AI 5G 통신 보안 강화', description: 'AI와 5G 기술을 활용해 사이버 보안을 개선한다. 30일 오전 열린 행사다.' },
    { title: '김민수 한국은행 방문', description: '김민수는 한국은행 통화정책을 논의했다. 기자 표기가 아닌 인물명 보존 사례다.' },
    { title: '국립중앙박물관 문화유산 전시', description: '국립중앙박물관이 문화유산 특별전을 개최했다. 11월 오후 관련 소식이다.' },
  ],
}

export const toNewsItems = (sample) => sample.map((item, index) => ({
  ...item,
  originallink: `https://example.test/news/${index}`,
  pubDate: 'Mon, 30 Nov 2026 09:00:00 +0900',
}))
