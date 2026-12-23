/* eslint-disable react-refresh/only-export-components */
import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'

// 기본은 단계별 화면. 예전 상세 화면은 주소 끝의 #old로 연다. 스타일이 섞이지 않게 바꿀 때마다 새로 읽는다.
const old = location.hash === '#old'
window.addEventListener('hashchange', () => location.reload())
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
const Screen = lazy(() => (old ? import('./App.jsx') : import('./steps/Steps.jsx')))
const bar = { padding: '10px 16px', background: '#ffe600', color: '#111', font: '15px/1.5 "Apple SD Gothic Neo","Malgun Gothic",sans-serif' }

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {old && <div style={bar}>이전 상세 화면입니다. 지하주차 공사비 중복, 대출 상환 누락 같은 계산 오류가 남아 있어 참고로만 쓰세요. <a href="#" style={{ color: '#111', fontWeight: 700 }}>새 화면으로</a></div>}
    <Suspense fallback={null}><Screen /></Suspense>
  </StrictMode>,
)
