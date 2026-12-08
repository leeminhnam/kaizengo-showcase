export type DemoContentType = 'web' | 'video'

export type ConnectionStatus = 'online' | 'offline' | 'unknown'

/** Bảng categories - Danh mục phân cấp cha - con (theo SRS 2.1) */
export interface CategoryRecord {
  id: number
  name: string
  slug: string
  parent_id: number | null
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

/** Bảng demo_configs - Cấu hình kết nối demo web trong mạng LAN (theo SRS 2.3) */
export interface DemoConfigRecord {
  id: number
  demo_id: number
  target_url: string
  health_check_path: string
  proxy_timeout: number
  last_checked_at: string | null
  connection_status: ConnectionStatus
}

/** Bảng demos - Nội dung demo web / video (theo SRS 2.2) */
export interface DemoRecord {
  id: number
  category_id: number
  name: string
  slug: string
  description: string
  thumbnail_url: string | null
  type: DemoContentType
  source_url: string | null
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
  config: DemoConfigRecord | null
}

/** Bảng users - Tài khoản quản trị hệ thống (theo SRS 2.4) */
export interface AdminUserRecord {
  id: number
  username: string
  is_active: boolean
  last_login_at: string | null
  created_at: string
  updated_at: string
}
