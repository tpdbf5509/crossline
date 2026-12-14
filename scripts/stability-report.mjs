// Portable local comparison for 0.1.5. Uses captured PNGs and measured samples only.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const destination = process.argv[2]
assert(destination, 'Expected output .html path')
const read = (key) => readFileSync('docs/measurements/' + key + '-0.1.5.json', 'utf8')
const campus = JSON.parse(read('campus-compare'))
const network = JSON.parse(read('network'))
const frames = JSON.parse(read('browser'))
const before = JSON.parse(read('stall-before'))
const stall = readFileSync('docs/measurements/stall-0.1.5.txt', 'utf8')
  .trim()
  .split('\n')
  .filter((s) => s.startsWith('{'))
  .map((s) => JSON.parse(s))
const [kept, resume] = stall
assert(kept.same && kept.locked && resume.samePlayer && resume.movement && before.closed === 1)
assert(frames.n === 100 && frames.samplesMS.length === 100 && frames.sockets === 1 && frames.locked)
assert(network.length === 9 && network.every((n) => n.miss === 0 && n.confirmed === 320))
const names = { court: '체육관', arrival: '입구', class: '교실', hall: '복도', window: '창밖' }
const image = (key, v) =>
  'data:image/png;base64,' +
  readFileSync('docs/screens/campus-0.1.' + v + '/' + key + '.png').toString('base64')
const scenes = Object.entries(names).map(([key, label]) => ({
  label,
  ...campus[key],
  old: image(key, 4),
  next: image(key, 5),
}))
const safe = (data) => JSON.stringify(data).replaceAll('<', '\\u003c')
const max = Math.max(...frames.samplesMS)
const bars = frames.samplesMS
  .map((v, i) => {
    const h = (120 * v) / max
    return (
      '<rect x="' +
      10 * i +
      '" y="' +
      (124 - h) +
      '" width="8" height="' +
      h +
      '" fill="' +
      (v > frames.p95MS ? '#ffb746' : '#32c7c8') +
      '"><title>' +
      (i + 1) +
      ' · ' +
      v.toFixed(1) +
      ' ms</title></rect>'
    )
  })
  .join('')
const html = `<!doctype html>
<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>CROSSLINE 0.1.5 · 플레이 안정성</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0a1426;color:#f4f7fa;font:16px/1.65 system-ui,sans-serif;word-break:keep-all}main{max-width:1100px;width:92%;margin:auto;padding:24px 0 60px}
header,nav,.row{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}header{border-bottom:1px solid #39455b;padding-bottom:15px;font-weight:750}header b{letter-spacing:-1px;font:bold italic 26px/1 Arial}em{color:#ffbc33}h1,h2,p{margin:10px 0}h1{font-size:clamp(22px,4vw,37px)}h2{font-size:23px}section{margin:28px 0 0;border-top:1px solid #39455b;padding-top:13px}small,p{color:#bbc9de}nav{justify-content:flex-start;margin:15px 0}button{background:#20304b;border:none;color:white;font:bold 15px system-ui;border-radius:5px;padding:9px 16px;cursor:pointer}button[aria-pressed=true]{color:#0a1426;background:#ffbc33}button:hover{outline:1px solid white}.shot{position:relative;aspect-ratio:16/9;overflow:hidden;--cut:50%;background:#111f35}.shot img,.shot input{position:absolute;inset:0;margin:0;width:100%;height:100%}#old{clip-path:inset(0 calc(100% - var(--cut)) 0 0)}.line{position:absolute;left:var(--cut);border-left:2px solid white;top:0;bottom:0}.shot input{opacity:0;cursor:ew-resize}.shot:focus-within{outline:2px solid #ffbc33}.line b{position:absolute;top:50%;border-radius:20px;transform:translate(-50%,-50%);background:white;color:#0b1731;padding:4px 10px}.tag{position:absolute;top:8px;background:#0a1426df;color:white;font-size:13px;padding:3px 10px;left:8px}.tag.r{left:auto;right:8px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:9px;margin-top:14px}.grid div{background:#14243c;padding:11px 16px;border-radius:6px;color:#bbc9de;font-size:14px}.grid strong{color:white;display:block;font-size:24px;font-variant-numeric:tabular-nums}.grid .accent{color:#53ded5}table{width:100%;text-align:right;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{padding:10px 5px;border-bottom:1px solid #30425e}th{color:#9db0ce;font-size:14px}td:first-child,th:first-child{text-align:left}svg{width:100%;background:#14243c;padding:10px;margin-top:12px}footer{font-size:14px;color:#9bb0cc;margin-top:25px} @media(max-width:600px){body{font-size:14px}.grid{grid-template-columns:1fr 1fr}.grid div{padding:9px}.grid strong{font-size:19px}button{font-size:14px;padding:8px 10px}th{font-size:12px}td{font-size:13px}}
</style>
<main>
<header><b>CROSS<em>LINE</em></b><span>0.1.5 &nbsp; / &nbsp; 2026.12.14</span></header>
<h1>스카이 캠퍼스 플레이 안정성</h1>
<p>같은 시점에서 촬영한 두 빌드입니다. 가운데 선을 움직여 왼쪽의 기존 화면과 오른쪽의 최적화 화면을 비교하세요.</p>
<nav id="scenes" aria-label="장면"></nav>
<div class="shot" id="shot"><img alt="최적화 화면" id="next"><img alt="기존 화면" id="old"><span class="tag">0.1.4</span><span class="tag r">0.1.5</span><span class="line"><b>↔</b></span><input id="divider" type="range" value="50" aria-label="기존 화면의 비율"></div>
<div class="grid" aria-live="polite">
<div>처리한 삼각형 감소<strong class="accent" id="reduction"></strong></div>
<div>0.1.4 삼각형<strong id="from"></strong></div><div>0.1.5 삼각형<strong id="to"></strong></div><div>그리기 호출 수<strong id="calls"></strong></div>
</div>
<p id="diff"></p>
<small>1152 × 648 · 그림자 켬 · 해상도 100% · 렌더링 한 프레임의 삼각형 수와 FPS는 서로 다른 지표입니다.</small>
<section><h2>브라우저 정지와 연결 복구</h2>
<p>입력 검사 직전 브라우저를 12.5초간 멈췄습니다. 기존 빌드는 연결을 닫고 마우스 잠금이 풀렸습니다. 수정 후에는 같은 연결에서 이동을 재개했습니다.</p>
<div class="grid">
<div>브라우저 정지 후 연결 종료<strong>${before.closed}회 → ${kept.closed}회</strong></div>
<div>서버 메시지 차단 후 재접속<strong>${(resume.recoveryMs / 1000).toFixed(2)}초</strong></div>
<div>무응답 시험 클라이언트 정리<strong>${(resume.evictionMs / 1000).toFixed(2)}초</strong></div>
</div>
<p>두 번째 시험에서는 서버 게임 메시지 ${resume.suppressed}건을 차단했습니다. 같은 방과 캐릭터로 돌아온 뒤 이동을 확인했습니다. 마지막 항목은 서버의 연결 확인에 응답하지 않은 별도 접속입니다.</p></section>
<section><h2>지연과 메시지 누락</h2>
<p>9개 조건에서 모두 320번째 입력까지 확인했습니다. 입력 확인 시간은 서버가 응답을 보내고 가상 클라이언트가 이를 처리할 때까지 걸리는 시간을 포함합니다.</p>
<nav id="loss" aria-label="목표 메시지 누락률"></nav>
<table><thead><tr><th>목표 왕복 시간</th><th>입력 확인 P95</th><th>위치 보정 P95</th><th>해석 실패</th></tr></thead><tbody id="rows"></tbody></table>
<small>로컬 가상 클라이언트 · 편도 지터 ±12ms · 애플리케이션 메시지 누락 · 소프트웨어 렌더링 시험과 CPU 공유</small>
</section>
<section><h2>프레임 간격 100회</h2>
<p>이 장비에는 실제 GPU가 없습니다. Chromium SwiftShader에서 게임이 화면을 그리기 시작한 간격을 측정했습니다. 사용자 PC의 예상 성능으로 해석할 수 없습니다.</p>
<div class="grid"><div>평균 FPS<strong>${frames.fps.toFixed(2)}</strong></div><div>하위 1% FPS<strong>${frames.onePercentLow.toFixed(2)}</strong></div><div>평균 간격<strong>${frames.meanFrameMS.toFixed(1)} ms</strong></div><div>P95 간격<strong>${frames.p95MS.toFixed(1)} ms</strong></div></div>
<svg viewBox="0 0 1000 130" role="img" aria-label="100개 프레임 간격 막대그래프">${bars}</svg>
<div class="row"><small>왼쪽부터 시간 순서 · <em>주황색은 P95 초과</em></small><small>최대 ${max.toFixed(1)} ms</small></div></section>
<footer>전용 서버와 Chromium을 같은 장비에서 실행한 로컬 시험입니다. 실제 인터넷 멀티플레이와 하드웨어 GPU 검증은 남아 있습니다.</footer>
</main>
<script>
const scenes=${safe(scenes)}, network=${safe(network)};
const el=id=>document.getElementById(id);
function tabs(id,labels,select){
 const nav=el(id);
 labels.forEach((label,i)=>{
  const b=document.createElement('button'); b.textContent=label;
  b.onclick=()=>{for(const item of nav.children)item.setAttribute('aria-pressed',String(item===b));select(i)};
  nav.append(b)
 });
 nav.firstChild.click()
}
tabs('scenes',scenes.map(x=>x.label),i=>{
 const v=scenes[i];
 el('old').src=v.old;el('next').src=v.next;
 el('reduction').textContent=v.reductionPct.toFixed(2)+'%';
 el('from').textContent=v.oldTriangles.toLocaleString('ko-KR');
 el('to').textContent=v.triangles.toLocaleString('ko-KR');
 el('calls').textContent=v.oldCalls+' → '+v.calls;
 el('diff').textContent='RGB 채널 중 하나라도 값 차이가 10을 넘는 픽셀은 전체의 '+v.pixelsAbove10Pct.toFixed(4)+'%입니다.'
})
el('divider').oninput=e=>el('shot').style.setProperty('--cut',e.target.value+'%')
tabs('loss',['누락 0%','누락 1%','누락 3%'],i=>{
 el('rows').replaceChildren();
 for(const n of network.filter(n=>n.targetLoss===[0,.01,.03][i])){
  const row=el('rows').insertRow();
  for(const x of [n.targetRTT+' ms',n.ackDelayP95.toFixed(1)+' ms',(n.correctionP95*100).toFixed(1)+' cm',n.miss+'건'])row.insertCell().textContent=x
 }
})
</script></html>`
writeFileSync(destination, html, { flag: 'wx' })
