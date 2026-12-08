'use client'

import { AntdRegistry } from '@ant-design/nextjs-registry'
import { App as AntdApp, ConfigProvider } from 'antd'
import viVN from 'antd/locale/vi_VN'
import type { ReactNode } from 'react'
import { kaizenGoTheme } from '@/theme/antdTheme'

export function AntdProvider({ children }: { children: ReactNode }) {
  return (
    <AntdRegistry layer>
      <ConfigProvider theme={kaizenGoTheme} locale={viVN}>
        <AntdApp>{children}</AntdApp>
      </ConfigProvider>
    </AntdRegistry>
  )
}
