# 건축사업 사업성 검토기

## 공사비 단가 갱신

```bash
npm run prices
```

- 조달청 공사비정보광장의 유형별 공사비(최근 4년 공고)와 건설공사비지수를 읽어 `src/steps/prices.js`를 새로 씁니다. 조달청은 분기마다 공사를 더합니다.
- 서울시 가이드라인은 격년 책자라 자동으로 읽지 못합니다. 새 책자가 나오면 `scripts/update-prices.mjs`의 `SEOUL`에서 판, 물가 기준 달, 신축 평균을 고친 뒤 실행합니다. 이미 나온 책자의 값은 실행할 때마다 최신 지수로 환산됩니다.
- 실행한 뒤 `npm test`로 확인하고 값이 크게 바뀌었으면 원문과 견줍니다. 전에 저장한 프로젝트는 그때 단가를 그대로 쓰고, 공사비 화면에서 최신 단가로 바꿀 수 있습니다.

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
