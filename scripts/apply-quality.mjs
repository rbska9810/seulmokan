import fs from 'node:fs';
import path from 'node:path';
import {coreSlugs,qualityArticle,insights} from './content-quality.mjs';
import {extraQuality} from './content-quality-extra.mjs';
import {guidesForTool,insightText} from './content-insights.mjs';
import {depth} from './content-depth.mjs';
import {depth2} from './content-depth-2.mjs';
import {depth4} from './content-depth-4.mjs';

const siteUpdated='2026-10-13';
const koDate=d=>{const [y,m,day]=d.split('-').map(Number);return `${y}년 ${m}월 ${day}일`};

const cleanHead=html=>html
  .replace(/<span class="mark">[ㅆS]<\/span>(?:쓸모칸|SEULMOKAN)/g,'SEULMOKAN')
  .replace(/<meta name="keywords"[^>]*>/gi,'')
  .replace(/<script[^>]+pagead2\.googlesyndication\.com[\s\S]*?<\/script>/gi,'')
  .replace(/<aside class="ad"[^>]*>[\s\S]*?<\/aside>/gi,'')
  .replace(/<div class="ad"[^>]*>[\s\S]*?<\/div>/gi,'')
  .replace(/<aside class="side">\s*<\/aside>/gi,'')
  .replace(/<div class="layout">/g,'<div class="layout quality-layout">');

const seoOverrides={
  'wage-converter':{
    title:'시급 계산기 | 시급·월급·연봉 환산, 주휴수당 포함',
    description:'시급과 주 근무시간을 입력하면 주휴수당을 포함한 주급·월급·연봉을 계산하고, 월급을 시급으로 역산합니다. 2026년 최저임금 기준 확인에 활용하세요.'
  },
  'date-calculator':{
    title:'날짜 계산기 | 두 날짜 사이 일수·며칠 후 날짜 계산',
    description:'시작일과 종료일 사이의 일수·주수·평일 수를 계산하고, 오늘부터 N일 후·전 날짜를 구합니다. 양끝 날짜 포함 여부도 선택할 수 있습니다.'
  },
  'area-converter':{
    title:'평수 계산기 | 제곱미터(㎡) 평 변환·아파트 면적표',
    description:'제곱미터(㎡)와 평을 양방향으로 바로 변환하세요. 59㎡·74㎡·84㎡ 아파트 공급면적과 전용면적을 구분하는 환산표도 함께 확인할 수 있습니다.'
  },
  'salary-calculator':{
    title:'2026 연봉 실수령액 계산기 | 월급·4대보험 공제',
    description:'2026년 연봉과 비과세액, 부양가족 수를 입력해 월 예상 실수령액과 국민연금·건강보험·고용보험·세금 공제액을 계산합니다.'
  },
  'severance-pay-calculator':{
    title:'퇴직금 계산기 | 입사일·최근 3개월 임금 자동 계산',
    description:'입사일과 퇴사일, 최근 3개월 급여를 입력하면 재직일수와 1일 평균임금, 예상 퇴직금을 자동으로 계산합니다.'
  },
  'text-diff-checker':{
    title:'텍스트 비교 사이트 | 글자·문장 차이 찾기',
    description:'두 텍스트를 붙여 넣으면 줄별 추가·삭제·변경 내용을 표시합니다. 문서, 코드, 문자 내용을 설치 없이 빠르게 비교하세요.'
  },
  'character-byte-counter':{
    title:'글자수·바이트 계산기 | 공백 포함·제외·UTF-8',
    description:'텍스트를 입력하면 공백 포함·제외 글자수, 단어·줄 수와 UTF-8 바이트를 실시간 계산합니다. 자기소개서와 문자 길이 확인에 활용하세요.'
  },
  'percentage-calculator':{
    title:'퍼센트·할인율 계산기 | 증감률·인상률·감소율 한 번에',
    description:'할인율과 할인 후 가격, 증감률(인상률·감소율), 전체 중 비율(%)을 한 번에 계산합니다. 원래 가격과 바뀐 가격을 넣으면 증감률도 바로 확인합니다.'
  },
  'typing-speed-test':{
    title:'타수 계산기 | 타자 속도 테스트·분당 타수·정확도',
    description:'30초·60초·120초 동안 한글 문장을 입력해 분당 타수(타/분)와 영문 환산 WPM, 정확도를 측정합니다. 계산식과 등급 기준도 함께 설명합니다.'
  },
  'lunch-worldcup':{
    title:'점심메뉴 월드컵 | 오늘 뭐 먹지? 32강 음식 추천',
    description:'오늘 뭐 먹을지 고민될 때 한식·중식·일식·분식 등 32가지 음식을 사진으로 비교해 점심 메뉴를 고르는 무료 이상형 월드컵입니다.'
  }
};

const relatedOverrides={
  'area-converter':['percentage-calculator','loan-calculator','date-calculator'],
  'salary-calculator':['wage-converter','severance-pay-calculator','percentage-calculator'],
  'severance-pay-calculator':['salary-calculator','wage-converter','date-calculator'],
  'text-diff-checker':['character-byte-counter','whitespace-remover','duplicate-line-remover'],
  'character-byte-counter':['text-diff-checker','whitespace-remover','case-converter'],
  'lunch-worldcup':['random-wheel','ladder-game','dice-coin'],
  'typing-speed-test':['character-byte-counter','pomodoro-timer','work-countdown']
};

const doc=(title,description,url,depth,body,schemaType='Article',dates={})=>{
  const prefix='../'.repeat(depth);
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | 쓸모칸</title><meta name="description" content="${description}"><meta name="google-adsense-account" content="ca-pub-9462573435168414"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${url}"><link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml"><meta property="og:type" content="article"><meta property="og:site_name" content="쓸모칸"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}"><meta property="og:image" content="https://www.seulmokan.com/assets/og-image.png"><link rel="stylesheet" href="${prefix}assets/site.css?v=20261012-1"><script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':schemaType,headline:title,description,url,author:{'@type':'Organization',name:'쓸모칸'},publisher:{'@type':'Organization',name:'쓸모칸',url:'https://www.seulmokan.com/'},datePublished:dates.published||'2026-09-20',dateModified:dates.modified||(url==='https://www.seulmokan.com/'||url.endsWith('/updates/')||url.endsWith('/insights/')?siteUpdated:'2026-09-20'),inLanguage:'ko-KR'})}</script></head><body><header><nav class="nav"><a class="brand" href="${prefix}"><span class="mark">ㅆ</span>쓸모칸</a><div class="navlinks"><a href="${prefix}#tools">핵심 도구</a><a href="${prefix}insights/">활용 가이드</a><a href="${prefix}about/">소개</a></div><button class="theme" data-theme aria-label="다크 모드">☾</button></nav></header>${body}<footer><div class="foot"><b>쓸모 있는 도구를 한 칸에</b><span><a href="${prefix}insights/">활용 가이드</a><a href="${prefix}guide/">사용가이드</a><a href="${prefix}updates/">업데이트</a><a href="${prefix}about/">소개</a><a href="${prefix}privacy/">개인정보처리방침</a><a href="${prefix}terms/">이용약관</a><a href="${prefix}contact/">문의</a></span><span>© <i data-year></i> SEULMOKAN</span></div></footer><script src="${prefix}assets/common.js?v=20260920-1"></script></body></html>`;
};

// 별도 서버(Cloudflare)에서 돌아가는 멀티플레이 게임. 쓸모칸에는 소개와 시작 링크만 둔다.
const partyGames=[
  ['nakseo','낙서한판','최대 10명','그림 맞히기'],
  ['mafia','마피아','4–10명','사회자 없는 마피아'],
  ['liar','라이어한판','3–10명','라이어 찾기'],
  ['sanro','산으로','3–10명','그림으로 전달하기'],
  ['cho','초성한판','최대 10명','초성 보고 맞히기'],
  ['omok','오목한판','2명 + 관전','다섯 개 잇기'],
  ['baduk','바둑한판','2명 + 관전','9줄부터 19줄'],
  ['https://play.seulmokan.com/telepa/','텔레파시','2–10명','같은 답 적기'],
  ['https://play.seulmokan.com/yagu/','숫자야구','2명 + 관전','숨긴 숫자 맞히기'],
  ['https://play.seulmokan.com/gilmak/','길막기','2명 + 관전','막고 먼저 건너기'],
  ['https://play.seulmokan.com/alkkagi/','알까기한판','2명 + 관전','튕겨서 밀어내기'],
  ['https://play.seulmokan.com/hamdae/','함대한판','2명 + 관전','숨은 함대 찾기'],
  ['https://play.seulmokan.com/spy/','스파이','3–10명','한 명만 장소 몰라'],
  ['https://play.seulmokan.com/gajja/','가짜 정답','3–10명','거짓 답으로 속이기'],
  ['https://play.seulmokan.com/ttang/','땅따먹기','2–10명','선 그어 땅 넓히기'],
  ['https://play.seulmokan.com/yeomso/','호랑이와 염소','2명 + 관전','잡거나 가두거나'],
  ['https://play.seulmokan.com/geumgo/','금고털이','3–8명','몰래 골라 털기'],
  ['https://play.seulmokan.com/omgyeo/','누가 옮겼어','5–10명','딸꾹질 옮긴 한 명 찾기'],
  ['https://play.seulmokan.com/gyeongmae/','몰래 경매','2명 + 관전','몰래 값 적고 눈치 싸움'],
  ['https://play.seulmokan.com/damjang/','담장 싸움','2명 + 관전','담 쳐서 땅 가두기'],
  ['https://play.seulmokan.com/morris/','나인 멘스 모리스','2명 + 관전','셋을 잇고 하나 없애기'],
  ['https://play.seulmokan.com/somun/','소문 시장','3–10명','귓속말로 속여 팔기'],
  ['https://play.seulmokan.com/amsan/','암산 결투','2명 + 관전','외우고 머리로 계산'],
  ['https://play.seulmokan.com/mugung/','무궁화 꽃이 피었습니다','2–10명','돌아보면 멈춰'],
  ['https://play.seulmokan.com/jido/','보물 지도 조각','3–10명','조각을 모아 먼저 파기'],
  ['https://play.seulmokan.com/gieok/','기억 도둑','2명 + 관전','기억했다 훔치기'],
  ['https://play.seulmokan.com/pok/','폭탄 끝말잇기','2–10명','터지기 전에 넘겨'],
  ['https://play.seulmokan.com/seorap/','비밀 서랍','2명 + 관전','묻고 서랍 맞히기'],
  ['https://play.seulmokan.com/mandu/','매운 만두','3–10명','먹을까, 냄새만 맡을까?'],
  ['https://play.seulmokan.com/nunchi/','눈치게임','3–10명','같이 누르면 걸려'],
  ['https://play.seulmokan.com/jeoul/','허풍 저울','2명 + 관전','작아도 큰소리'],
  ['https://play.seulmokan.com/yasijang/','야시장 자리싸움','3–10명','먼저 사는 사람이 임자'],
  ['https://play.seulmokan.com/deungdae/','등대지기','2명 + 관전','빛으로 바다 물들이기']
];
// 주소가 전체 URL이면 그대로, 아니면 서브도메인
const gameUrl=id=>id.startsWith('https://')?id:`https://${id}.seulmokan.com/`;
// 컴퓨터랑 혼자서도 할 수 있는 게임
const soloGames=new Set(['오목한판','바둑한판','숫자야구','길막기','알까기한판','함대한판','호랑이와 염소','몰래 경매','담장 싸움','나인 멘스 모리스','암산 결투','기억 도둑','비밀 서랍','허풍 저울','등대지기']);
const playButton=`<a class="btn play-btn" href="https://play.seulmokan.com/">친구랑 게임하기 →</a>`;
const gamesUpdated='2026-12-26';
// 썸네일 파일 이름: 서브도메인 또는 주소의 마지막 경로
const thumbId=id=>id.startsWith('https://')?id.split('/').at(-2):id;
const gameCard=([id,title,players,desc],heading='h3',prefix='./')=>`<a class="quality-card game-card" href="${gameUrl(id)}"><img class="game-thumb" src="${prefix}assets/game-thumbs/${thumbId(id)}.webp" alt="" width="640" height="336" loading="lazy" decoding="async"><span>친구랑 · ${players}${soloGames.has(title)?' <small class="solo">혼자도 돼</small>':''}</span><${heading}>${title}</${heading}><p>${desc}</p><i class="btn game-start">게임 시작 →</i></a>`;

export function applyQuality({root,base,tools,infoPages,notes,guideDetails,esc}){
  const bySlug=new Map(tools.map(tool=>[tool[0],tool]));
  for(const [slug,title,category,description] of tools){
    const file=path.join(root,'tools',slug,'index.html');
    let html=cleanHead(fs.readFileSync(file,'utf8'));
    const isCore=coreSlugs.has(slug);
    html=html.replace(/<meta name="robots" content="[^"]*">/,`<meta name="robots" content="${isCore?'index,follow,max-image-preview:large':'noindex,follow'}">`);
    const seo=seoOverrides[slug];
    const metaDescription=seo?.description||(description.length<30?`${description} 입력값과 결과를 한 화면에서 확인합니다.`:description);
    if(seo){
      html=html.replace(/<title>[^<]*<\/title>/,`<title>${esc(seo.title)} | 쓸모칸</title>`);
      html=html.replace(/<meta property="og:title" content="[^"]*">/,`<meta property="og:title" content="${esc(seo.title)}">`);
      html=html.replace(/<meta property="og:description" content="[^"]*">/,`<meta property="og:description" content="${esc(seo.description)}">`);
      html=html.replace(/<meta name="twitter:title" content="[^"]*">/,`<meta name="twitter:title" content="${esc(seo.title)}">`);
      html=html.replace(/<meta name="twitter:description" content="[^"]*">/,`<meta name="twitter:description" content="${esc(seo.description)}">`);
    }
    html=html.replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${esc(metaDescription)}">`);
    const guide=guideDetails[slug];
    const article=isCore
      ? `<article class="content-card tool-guide quality-article" data-guide="quality"><h2>${esc(title)} 사용 방법</h2><p>${esc(guide[0])}</p><h2>결과에서 확인할 내용</h2><p>${esc(guide[1])}</p>${qualityArticle(slug)}${notes[slug]||''}<h2>사용 전 꼭 확인하세요</h2><p>${esc(guide[2])}</p>${depth4[slug]?'<p class="editorial">도구 설명 최종 수정: 2026년 11월 5일</p>':depth2[slug]?'<p class="editorial">도구 설명 최종 수정: 2026년 10월 28일</p>':depth[slug]?'<p class="editorial">도구 설명 최종 수정: 2026년 10월 23일</p>':extraQuality[slug]?'<p class="editorial">도구 설명 최종 수정: 2026년 10월 9일</p>':''}</article>`
      : `<article class="content-card tool-guide lab-article" data-guide="lab"><div class="lab-notice"><b>실험실 기능</b><p>이 페이지는 기능을 유지하되 검색 색인과 광고 대상에서 제외했습니다. 사용 의견을 반영해 설명과 검증 기준을 보강한 뒤 핵심 도구로 전환합니다.</p></div><h2>${esc(title)} 사용 방법</h2><ol><li>${esc(guide[0])}</li><li>${esc(guide[1])}</li></ol><h2>사용 전 확인</h2><p>${esc(guide[2])}</p>${notes[slug]||''}</article>`;
    html=html.replace(/<article class="content-card tool-guide"[\s\S]*?<\/article>/,article);
    const sameCategory=tools.filter(t=>t[0]!==slug&&coreSlugs.has(t[0])&&t[2]===category);
    const fallback=tools.filter(t=>t[0]!==slug&&coreSlugs.has(t[0])&&t[2]!==category);
    const related=relatedOverrides[slug]
      ? relatedOverrides[slug].map(id=>bySlug.get(id)).filter(Boolean)
      : [...sameCategory,...fallback].slice(0,3);
    html=html.replace(/<div class="related">[\s\S]*?<\/div>/,`<div class="related">${related.map(t=>`<a href="../${t[0]}/">${esc(t[1])} →</a>`).join('')}</div>`);
    fs.writeFileSync(file,html);
  }

  const insightCards=Object.entries(insights).map(([slug,item])=>`<a class="quality-card" href="./${slug}/"><span>${item.tool[1]} 가이드 · ${item.updated}</span><h2>${item.title}</h2><p>${item.description}</p><b>읽어보기 →</b></a>`).join('');
  const insightIndex=doc('쓸모칸 활용 가이드','계산·이미지·문서 도구를 정확하고 안전하게 쓰기 위한 쓸모칸의 원문 가이드입니다.',base+'insights/',1,`<main class="wrap"><div class="crumb"><a href="../">홈</a> / 활용 가이드</div><section class="hero"><div class="eyebrow">ORIGINAL GUIDES</div><h1>도구를 제대로 쓰는 방법</h1><p class="lead">급여·퇴직금·부동산 면적·부가세 같은 생활 계산부터 문서 작성, 이미지와 데이터 처리까지. 계산기에 숫자를 넣기 전에 알아야 할 기준과 실제 계산 예시를 공식 자료를 바탕으로 정리했습니다.</p></section><section class="content-card quality-article"><h2>가이드 작성 원칙</h2><ul><li>예시 숫자는 쓸모칸 계산기와 같은 식으로 직접 계산해 검산합니다.</li><li>법령·요율처럼 바뀌는 기준은 적용 연도를 밝히고, 확인할 수 있는 공식 자료를 함께 적습니다.</li><li>개인 상황에 따라 결과가 달라지는 부분은 단정하지 않고 확인 방법을 안내합니다.</li><li>기준이 바뀌면 본문과 수정일을 함께 고치고 <a href="../updates/">업데이트 기록</a>에 남깁니다.</li></ul></section><section class="quality-grid">${insightCards}</section></main>`,'CollectionPage');
  fs.mkdirSync(path.join(root,'insights'),{recursive:true});
  fs.writeFileSync(path.join(root,'insights','index.html'),insightIndex);
  for(const [slug,item] of Object.entries(insights)){
    const related=bySlug.get(item.tool[0]);if(!related)throw Error(`${slug}: 연결 도구 없음`);
    const others=Object.entries(insights).filter(([key,x])=>key!==slug).sort(([,x],[,y])=>(y.tool[0]===item.tool[0])-(x.tool[0]===item.tool[0])).slice(0,4);
    const minutes=Math.max(3,Math.round(insightText(item).length/500));
    const body=`<main class="wrap"><div class="crumb"><a href="../../">홈</a> / <a href="../">활용 가이드</a> / ${item.title}</div><article class="content-card insight-article"><div class="eyebrow">쓸모칸 활용 가이드</div><h1>${item.title}</h1><p class="lead">${item.description}</p><div class="editorial"><b>작성·검토: 쓸모칸 운영자</b><span>게시 ${item.published} · 최종 수정 ${item.updated} · 읽는 시간 약 ${minutes}분</span></div>${item.body}<p class="article-disclaimer">이 글은 일반적인 기준을 설명하는 정보이며 개인별 법률·세무 판단을 대신하지 않습니다. 중요한 결정 전에는 본문에 적은 공식 기관 자료나 전문가 상담으로 확인하세요. 내용 오류는 <a href="../../contact/">문의 페이지</a>로 알려주시면 확인 후 수정합니다.</p><section class="guide-next"><h2>직접 계산해 보기</h2><p>본문의 예시를 내 조건으로 바꿔 확인해 보세요.</p><a class="btn" href="../../tools/${related[0]}/">${related[1]} 열기</a></section><section class="related-guides"><h2>함께 읽으면 좋은 가이드</h2><ul>${others.map(([key,x])=>`<li><a href="../${key}/">${x.title}</a></li>`).join('')}</ul></section></article></main>`;
    const dir=path.join(root,'insights',slug);fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,'index.html'),doc(item.title,item.description,base+'insights/'+slug+'/',2,body,'Article',{published:item.published,modified:item.updated}));
  }

  const updatesBody=`<main class="wrap"><div class="crumb"><a href="../">홈</a> / 업데이트</div><article class="content-card quality-article"><div class="eyebrow">SITE UPDATES</div><h1>쓸모칸 업데이트 기록</h1><p class="lead">도구의 기능과 설명을 언제, 왜 바꿨는지 공개합니다. 오류를 발견했다면 <a href="../contact/">문의 페이지</a>로 알려주세요.</p><h2>2026년 12월 26일 · 친구랑 하는 게임 18종 추가</h2><p>${partyGames.slice(15).map(([id,title])=>`<a href="${gameUrl(id)}">${title}</a>`).join(', ')}을 <a href="../">홈</a>과 <a href="../lab/">실험실</a>에 추가했습니다. 이제 게임은 모두 ${partyGames.length}개이고, 그중 ${soloGames.size}개는 컴퓨터를 상대로 혼자서도 할 수 있습니다.</p><h2>2026년 12월 25일 · 친구랑 하는 게임 8종 추가</h2><p>${partyGames.slice(7,15).map(([id,title])=>`<a href="${gameUrl(id)}">${title}</a>`).join(', ')}을 <a href="../">홈</a>과 <a href="../lab/">실험실</a>에 추가했습니다. 이제 게임은 모두 15개이고, ${[...soloGames].slice(0,6).join('·')}은 컴퓨터를 상대로 혼자서도 할 수 있습니다.</p><h2>2026년 12월 24일 · 친구랑 링크로 하는 게임 3종</h2><p>여럿이 같이 하는 실시간 게임 ${partyGames.slice(0,3).map(([id,title,players])=>`<a href="${gameUrl(id)}">${title}</a>(${players})`).join(', ')}을 <a href="../">홈</a>과 <a href="../lab/">실험실</a>에 추가했습니다. 링크를 친구에게 보내 함께 들어오면 됩니다.</p><h2>2026년 11월 5일 · 타수 계산기 복구와 인기 도구 설명 보강</h2><p><a href="../tools/typing-speed-test/">타자 속도 테스트</a>를 다시 검색 색인에 포함하고, 타수 계산식(입력 글자 수 ÷ 시간 × 60), 영문 WPM 환산, 정확도 계산 방식과 등급 기준을 설명했습니다. 자모 기준 타수와의 차이도 함께 적었습니다. <a href="../tools/lunch-worldcup/">점심 메뉴 월드컵</a>에는 모드별 선택 횟수와 인원·상황별 사용법을, <a href="../tools/character-byte-counter/">글자수·바이트 계산기</a>에는 공백 포함·제외 기준과 인코딩별 바이트 계산 사례를 추가했습니다.</p><h2>2026년 10월 28일 · 도구 설명 심화와 공개 도구 정리</h2><p>시급·퇴직금·연봉 같은 계산기부터 시간대 변환, 타임스탬프, JSON, 이미지 압축, 비밀번호 생성, 서식 도구까지 핵심 도구 34개의 페이지에 계산 방식, 직접 검산한 계산 사례, 자주 하는 실수, 자주 묻는 질문을 추가했습니다. 입력만 하면 끝나는 가벼운 도구인 사다리타기, 룰렛, 주사위·동전, 난수 생성기, 닉네임 생성기, 타자 속도 테스트는 설명 깊이를 충분히 보강하기 전까지 <a href="../lab/">실험실</a>로 옮기고 검색 색인에서 제외했습니다. 기능은 그대로 사용할 수 있습니다.</p><h2>2026년 10월 23일 · 계산기 설명 보강</h2><p><a href="../tools/severance-pay-calculator/">퇴직금 계산기</a>, <a href="../tools/wage-converter/">시급 계산기</a>, <a href="../tools/salary-calculator/">연봉 실수령액 계산기</a> 등 13개 도구에 계산식과 실제 계산 사례를 추가했습니다.</p><h2>2026년 10월 13일 · 가이드 7편 추가</h2><p>별도 설명 글이 없던 도구를 위해 <a href="../insights/annual-leave-calculation/">연차 계산법</a>, <a href="../insights/unit-conversion-table/">생활 단위 환산표</a>, <a href="../insights/time-zone-dst-guide/">해외 시차와 서머타임</a>, <a href="../insights/qr-code-print-guide/">QR코드 인쇄 가이드</a>, <a href="../insights/pomodoro-technique-guide/">뽀모도로 기법</a>, <a href="../insights/unix-timestamp-guide/">유닉스 타임스탬프</a>, <a href="../insights/px-rem-css-units/">px와 rem 차이</a>를 새로 썼습니다. 세계 시간 변환기, 단위 변환기, QR코드 생성기 등 관련 도구 페이지에서 바로 읽을 수 있도록 연결했습니다.</p><h2>2026년 10월 12일 · 활용 가이드 전면 개편</h2><p>짧은 요약 수준이던 활용 가이드 12편을 실제 계산 예시, 비교표, 자주 묻는 질문과 공식 자료 링크를 갖춘 장문 글로 다시 썼고, <a href="../insights/minimum-wage-2026-monthly-pay/">최저시급 월급 환산</a>, <a href="../insights/loan-repayment-methods/">대출 상환 방식 비교</a>, <a href="../insights/korean-age-rules/">만 나이 계산법</a>, <a href="../insights/employment-contract-checklist/">근로계약서 체크리스트</a> 등 10편을 새로 추가했습니다. 각 도구 페이지에는 관련 가이드 링크를 연결했습니다. 또한 <a href="../tools/vat-calculator/">부가세 계산기</a>에서 합계 110,000원을 ‘버림’으로 계산하면 공급가액이 99,999원으로 표시되던 소수점 오차를 정수 계산 방식으로 고쳤습니다. 설명할 정보가 적은 운세와 단순 미니게임 7개는 <a href="../lab/">실험실</a>로 옮기고 검색 색인에서 제외했습니다.</p><h2>2026년 10월 9일 · 도구별 설명 보강</h2><p>공개 도구 68개의 사용 안내를 전부 점검했습니다. 특히 별도의 실제 예시가 없던 36개 페이지에 입력 사례, 결과 해석, 지원 범위와 완료 전 확인사항을 추가했습니다. 예를 들어 <a href="../tools/korean-age-calculator/">만 나이 계산기</a>는 세 가지 나이 기준을 실제 생년월일로 비교하고, <a href="../tools/unix-timestamp-converter/">타임스탬프 변환기</a>는 초와 밀리초 혼동을 설명합니다. 이후 같은 빈 안내가 새 도구에 생기면 사이트 생성 단계에서 오류가 나도록 검사합니다.</p><h2>2026년 10월 7일 · 점심 메뉴 월드컵</h2><p><a href="../tools/lunch-worldcup/">점심 메뉴 월드컵</a>의 선택 흐름과 검색 결과 설명을 개선하고 시작·선택·완료 이벤트를 추가했습니다. 메뉴를 직접 일일이 입력하지 않아도 준비된 후보로 바로 진행할 수 있고, 결과를 친구와 공유할 수 있습니다.</p><h2>2026년 10월 3일 · 검색 결과 설명</h2><p>실수령액, 평수, 글자수 같은 주요 도구의 제목과 설명을 실제 기능에 맞게 다듬었습니다. 페이지마다 같은 홍보 문구를 반복하는 대신 사용자가 입력하는 값과 얻는 결과를 설명했습니다.</p><h2>2026년 9월 30일 · 가이드와 사용 흐름</h2><p>퇴직금·실수령액·이미지 형식처럼 계산 결과를 해석해야 하는 주제에 <a href="../insights/">활용 가이드</a>를 확장했습니다. 개인정보를 포함한 도구 입력값은 분석 이벤트로 보내지 않으면서 도구 실행과 결과 표시 여부만 집계하도록 했습니다.</p><h2>검수와 제보</h2><p>공개 전에는 내부 링크, 메타데이터, 모바일 가로 넘침과 도구 초기화를 검사합니다. 계산이나 문서 결과가 중요한 업무에 쓰인다면 화면의 기준과 공식 자료를 함께 확인하세요. 오류 제보에는 도구 이름, 재현 순서와 기대 결과를 적어주시면 확인에 도움이 됩니다.</p></article></main>`;
  fs.mkdirSync(path.join(root,'updates'),{recursive:true});
  fs.writeFileSync(path.join(root,'updates','index.html'),doc('업데이트 기록','쓸모칸 도구와 활용 가이드의 변경 내용, 검수 방식과 오류 제보 방법을 날짜별로 공개합니다.',base+'updates/',1,updatesBody,'Article',{modified:gamesUpdated}));

  const labTools=tools.filter(t=>!coreSlugs.has(t[0]));
  const labBody=`<main class="wrap"><div class="crumb"><a href="../">홈</a> / 실험실</div><section class="hero"><div class="eyebrow">LAB</div><h1>쓸모칸 실험실</h1></section><section id="play"><div class="play-head"><h2 class="home-title">친구랑 링크로</h2>${playButton}</div><div class="games">${partyGames.map(g=>gameCard(g,'h2','../')).join('')}</div></section><section class="tool-directory">${[...labTools].sort((a,b)=>(b[2]==='미니게임')-(a[2]==='미니게임')).map(([slug,title,cat,desc])=>`<a class="quality-card" href="../tools/${slug}/"><span>${cat}</span><h2>${title}</h2></a>`).join('')}</section></main>`;
  let labHtml=doc('쓸모칸 실험실','보완 중인 유틸리티와 미니게임을 모은 쓸모칸 실험실입니다.',base+'lab/',1,labBody,'CollectionPage').replace('index,follow,max-image-preview:large','noindex,follow');
  fs.mkdirSync(path.join(root,'lab'),{recursive:true});fs.writeFileSync(path.join(root,'lab','index.html'),labHtml.replace('site.css?v=20261012-1','site.css?v=20261226-2'));

  const categoryPriority=['미니게임','일상·사무','텍스트·문서','퍼블리싱·프론트엔드','취업 준비','서식·문서 생성','기타 유틸리티','운세·재미'];
  const categories=[...new Set(tools.filter(t=>coreSlugs.has(t[0])).map(t=>t[2]))].sort((a,b)=>{const ai=categoryPriority.indexOf(a),bi=categoryPriority.indexOf(b);return (ai<0?999:ai)-(bi<0?999:bi)});
  const tile=([slug,title,,desc])=>`<a class="tile tool-result" data-search="${title} ${desc}" href="./tools/${slug}/">${title}</a>`;
  const directory=categories.map(cat=>{const list=tools.filter(t=>coreSlugs.has(t[0])&&t[2]===cat),games=cat==='미니게임'?partyGames:[];return `<section class="cat"><h2>${cat} <small>${list.length+games.length}개</small></h2><div class="tiles">${games.map(([id,title])=>`<a class="tile tool-result" data-search="${title} 친구 게임" href="${gameUrl(id)}">${title}</a>`).join('')}${list.map(tile).join('')}</div></section>`}).join('');
  const homeBody=`<main><section class="home-hero"><div class="wrap"><h1 class="home-logo"><span class="mark">ㅆ</span>쓸모칸</h1></div></section><div class="wrap home-main"><section id="play"><div class="play-head"><h2 class="home-title">친구랑 링크로</h2>${playButton}</div><div class="games collapsed" id="home-games">${partyGames.map(g=>gameCard(g)).join('')}</div><button type="button" class="btn secondary more-games" aria-controls="home-games" aria-expanded="false">게임 더 보기</button></section><section id="tools"><label class="directory-search"><input id="tool-search" type="search" placeholder="도구 검색" aria-label="도구 검색"></label>${directory}<p class="lab-link"><a href="./lab/">운세·미니게임 더 보기 →</a></p></section></div></main><script>document.querySelector('.more-games').addEventListener('click',e=>{document.getElementById('home-games').classList.remove('collapsed');e.currentTarget.hidden=true});document.getElementById('tool-search').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();document.querySelectorAll('.tool-result').forEach(x=>x.hidden=!x.dataset.search.toLowerCase().includes(q));document.querySelectorAll('.cat').forEach(c=>c.hidden=!c.querySelector('.tool-result:not([hidden])'));});</script>`;
  fs.writeFileSync(path.join(root,'index.html'),doc('쓸모칸 — 무료 온라인 도구','계산, 이미지, 문서 작업을 설치 없이 처리하고 입력 예시와 결과 해석까지 확인하는 무료 온라인 도구 모음입니다.',base,0,homeBody,'WebSite',{modified:gamesUpdated}).replace('<meta property="og:type" content="article">','<meta property="og:type" content="website">').replace('site.css?v=20261012-1','site.css?v=20261226-2'));

  const privacy=path.join(root,'privacy','index.html');
  let privacyHtml=cleanHead(fs.readFileSync(privacy,'utf8'));
  privacyHtml=privacyHtml.replace(/<article class="content-card">[\s\S]*?<\/article>/,`<article class="content-card quality-article"><p><b>시행일: 2026년 9월 13일 · 최종 수정일: 2026년 9월 30일</b></p><h2>입력 데이터와 파일</h2><p>일반 계산·텍스트·이미지 도구는 입력 내용을 현재 브라우저에서 처리하며 쓸모칸 서버에 저장하지 않습니다. 공인 IP 확인과 QR 생성처럼 외부 요청이 필요한 기능은 해당 실행 화면에서 전송 대상과 목적을 따로 안내합니다.</p><h2>방문 통계(Google Analytics)</h2><p>서비스 개선과 유입 경로 분석을 위해 Google Analytics 4를 사용합니다. 페이지 주소, 브라우저·기기 정보, 대략적인 지역, 방문·스크롤 및 도구 실행·결과 표시·복사·다운로드 같은 상호작용이 수집될 수 있습니다. 도구에 입력한 텍스트·파일·계산값과 결과 내용은 분석 이벤트에 포함하지 않으며 광고 개인화 신호는 사용하지 않습니다. 브라우저의 쿠키 차단 또는 Google Analytics 차단 기능으로 수집을 제한할 수 있습니다.</p><h2>호스팅과 외부 라이브러리</h2><p>사이트는 GitHub Pages에서 제공됩니다. 글꼴, 문서 변환 라이브러리와 AI 모델을 jsDelivr 등 CDN에서 내려받을 때 해당 사업자가 IP 주소, 브라우저 정보와 요청 시각 같은 기술 로그를 처리할 수 있습니다.</p><h2>광고, 쿠키와 접속 정보</h2><p>Google Analytics 및 광고 파트너는 쿠키, 웹 비콘, IP 주소 또는 유사 기술을 이용해 이용 현황과 광고 성과를 측정할 수 있습니다. 필요한 지역에는 동의·거부 수단을 제공합니다. Google의 처리 방식은 <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">Google 파트너 사이트 정책</a>에서 확인할 수 있습니다.</p><h2>이메일 문의</h2><p>contact@seulmokan.com으로 보낸 발신 주소, 제목과 본문은 Cloudflare Email Routing을 거쳐 운영자 메일함으로 전달되며 문의 확인과 답변 목적으로 보관될 수 있습니다. 주민등록번호, 계좌·카드정보와 같은 민감정보는 보내지 마세요.</p><h2>열람·삭제 요청</h2><p>개인정보 관련 문의와 정정·삭제 요청은 contact@seulmokan.com으로 접수할 수 있습니다. 외부 서비스가 처리한 정보는 해당 서비스의 정책과 절차가 적용됩니다.</p></article>`);
  fs.writeFileSync(privacy,privacyHtml);

  const about=path.join(root,'about','index.html');
  let aboutHtml=cleanHead(fs.readFileSync(about,'utf8'));
  aboutHtml=aboutHtml.replace(/<article class="content-card">[\s\S]*?<\/article>/,`<article class="content-card quality-article"><h2>누가 운영하나요?</h2><p>쓸모칸은 대한민국에서 개인 운영자가 직접 기획하고 개발하는 무료 온라인 유틸리티 서비스입니다. 문의와 오류 제보는 contact@seulmokan.com으로 받습니다.</p><h2>무엇을 해결하나요?</h2><p>설치가 번거로운 작은 계산과 변환, 문서 초안 작업을 브라우저에서 빠르게 끝내도록 돕습니다. 숫자나 파일만 반환하지 않고 입력 자료, 결과 해석과 주의할 점을 해당 도구에 함께 기록합니다.</p><h2>도구를 공개하는 기준</h2><ul><li>정상값뿐 아니라 빈 값과 범위를 벗어난 입력도 확인합니다.</li><li>계산 결과가 실제 제도나 계약에 영향을 줄 수 있으면 공식 확인 경로와 한계를 표시합니다.</li><li>사용자 파일은 가능한 한 브라우저 안에서 처리하고 외부 전송이 필요한 기능은 화면에서 알립니다.</li><li>오류 제보가 들어오면 재현한 뒤 기능과 안내문을 함께 수정합니다.</li></ul><h2>활용 가이드는 어떻게 작성하나요?</h2><p>도구만으로는 답하기 어려운 질문, 예를 들어 "왜 내 퇴직금은 계산기와 다를까", "84㎡는 왜 34평형일까" 같은 질문에 답하기 위해 <a href="../insights/">활용 가이드</a>를 씁니다. 글마다 실제 숫자로 계산한 예시를 넣고, 그 숫자는 쓸모칸 계산기와 같은 식으로 다시 계산해 확인합니다. 최저임금, 4대보험 요율, 국민연금 기준소득월액처럼 해마다 바뀌는 기준은 적용 연도를 밝히고 고용노동부·국세청·국민연금공단 등 공식 자료 링크를 함께 적습니다.</p><h2>정확성과 한계</h2><p>급여·세금·법률과 관련된 글과 도구는 일반적인 기준을 설명하는 참고 자료입니다. 개인의 계약 조건, 회사 규정, 예외 규정에 따라 결과가 달라질 수 있어 중요한 결정 전에는 공식 기관이나 전문가에게 확인하도록 안내합니다. 기준이 바뀌거나 오류가 확인되면 본문과 수정일을 고치고 <a href="../updates/">업데이트 기록</a>에 무엇을 바꿨는지 남깁니다.</p><h2>광고와 제휴</h2><p>광고나 제휴 링크를 제공하는 경우 본문 및 도구와 구분해 표시하고, 작업 흐름을 가리거나 결과 확인을 방해하지 않도록 배치합니다. 광고 수익이 도구의 계산 결과나 가이드의 내용에 영향을 주지 않습니다.</p><p><b>최종 수정일: 2026년 10월 12일</b></p></article>`);
  fs.writeFileSync(about,aboutHtml);

  for(const slug of Object.keys(infoPages)){
    const file=path.join(root,slug,'index.html');
    fs.writeFileSync(file,cleanHead(fs.readFileSync(file,'utf8')).replace(/최종 수정일: 2026년 9월 13일/g,'최종 수정일: 2026년 9월 20일'));
  }
  const urls=[base,...Object.keys(infoPages).map(x=>base+x+'/'),base+'insights/',...Object.keys(insights).map(x=>base+'insights/'+x+'/'),base+'updates/',...tools.filter(t=>coreSlugs.has(t[0])).map(t=>base+'tools/'+t[0]+'/')];
  fs.writeFileSync(path.join(root,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>{const slug=u.match(/\/tools\/([^/]+)\/$/)?.[1];const guideSlug=u.match(/\/insights\/([^/]+)\/$/)?.[1];const date=u===base||u===base+'updates/'?gamesUpdated:slug&&depth4[slug]?'2026-11-05':slug&&depth2[slug]?'2026-10-28':slug&&depth[slug]?'2026-10-23':guideSlug?insights[guideSlug].updated:u===base||u===base+'updates/'||u===base+'insights/'||u===base+'about/'||slug&&guidesForTool(slug).length?siteUpdated:slug&&extraQuality[slug]?'2026-10-09':'2026-10-03';return `  <url><loc>${u}</loc><lastmod>${date}</lastmod></url>`}).join('\n')+'\n</urlset>\n');

  const htmlFiles=[];const walk=dir=>{for(const item of fs.readdirSync(dir,{withFileTypes:true})){if(['.git','node_modules'].includes(item.name))continue;const full=path.join(dir,item.name);if(item.isDirectory())walk(full);else if(item.name.endsWith('.html'))htmlFiles.push(full);}};walk(root);
  for(const file of htmlFiles){let html=cleanHead(fs.readFileSync(file,'utf8'));fs.writeFileSync(file,html);}
  console.log(`quality pass: ${coreSlugs.size} core tools, ${labTools.length} lab tools, ${Object.keys(insights).length} guides, ${urls.length} indexed URLs`);
}
