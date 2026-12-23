// 보고서 글꼴을 받아 PDF를 만든다. 글꼴이 커서 누를 때만 받는다.
import regular from '../assets/fonts/report-regular.ttf?url';
import bold from '../assets/fonts/report-bold.ttf?url';
import { buildReport } from './report.js';
export { reportName } from './report.js';

const font = async u => { const r = await fetch(u); if (!r.ok) throw new Error('보고서 글꼴을 받지 못했습니다. 인터넷 연결을 확인하세요.'); return r.arrayBuffer(); };
export const build = async (s, alts, o) => { const [r, b] = await Promise.all([font(regular), font(bold)]); return buildReport(s, alts, { regular: r, bold: b }, o); };
