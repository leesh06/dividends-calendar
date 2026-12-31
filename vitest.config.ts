import { defineConfig } from 'vitest/config'

// 앱을 쓰는 곳과 같은 시간대에서 날짜 계산을 확인
process.env.TZ = 'Asia/Seoul'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    env: { VITE_GAS_WEB_APP_URL: 'https://gas.test/exec' },
  },
})
