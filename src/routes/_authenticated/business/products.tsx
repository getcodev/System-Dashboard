import { createFileRoute } from '@tanstack/react-router'
import { ProductsManagement } from '@/features/products'

export const Route = createFileRoute('/_authenticated/business/products')({
  component: ProductsManagement,
})
