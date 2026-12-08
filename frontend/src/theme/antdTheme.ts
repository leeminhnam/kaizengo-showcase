import type { ThemeConfig } from 'antd'

export const kaizenGoTheme: ThemeConfig = {
  token: {
    colorPrimary: '#DD3333',
    colorPrimaryHover: '#C52B2B',
    colorPrimaryActive: '#B32424',
    colorText: '#262A2D',
    colorTextSecondary: '#58636B',
    colorBgContainer: '#FFFFFF',
    colorBgLayout: '#F0F3F3',
    colorBorder: '#E8EDED',
    colorSplit: '#E8EDED',
    borderRadius: 8,
    borderRadiusLG: 12,
    borderRadiusSM: 4,
    controlHeightLG: 56,
    controlHeight: 48,
    fontFamily: "var(--font-inter), 'Inter', system-ui, -apple-system, sans-serif",
  },
  components: {
    Button: {
      borderRadius: 8,
      borderRadiusLG: 8,
      controlHeightLG: 56,
      controlHeight: 52,
      controlHeightSM: 40,
      fontWeight: 600,
      primaryShadow: 'none',
      defaultShadow: 'none',
    },
    Input: {
      borderRadius: 8,
      borderRadiusLG: 8,
      colorBgContainer: '#F3F4F4',
      colorBorder: 'transparent',
      hoverBorderColor: '#D9DEDF',
      activeBorderColor: '#262A2D',
      activeShadow: '0 0 0 2px rgba(38, 42, 45, 0.16)',
      controlHeightLG: 60,
      controlHeight: 48,
      paddingInlineLG: 20,
      paddingInline: 16,
    },
    Select: {
      borderRadius: 8,
      colorBgContainer: '#F3F4F4',
      colorBorder: 'transparent',
      hoverBorderColor: '#D9DEDF',
      activeBorderColor: '#262A2D',
      controlHeight: 52,
    },
    Card: {
      borderRadiusLG: 16,
      colorBorderSecondary: 'transparent',
    },
    Tag: {
      borderRadiusSM: 4,
    },
    Modal: {
      borderRadiusLG: 16,
    },
  },
}
