import { Button } from '@/components/ui'
export default function NotFoundPage() {
  return <main className="max-w-[1120px] mx-auto p-8"><h1 className="text-2xl">Không tìm thấy nội dung</h1><p className="my-4">Demo hoặc danh mục không tồn tại, hoặc đã ngừng công khai.</p><Button href="/library">Quay lại thư viện</Button></main>
}
