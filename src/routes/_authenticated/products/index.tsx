import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { ProductsAndPlansHub } from '@/features/products'

/**
 * 修正 3 & 修正 7：/products 默认首屏激活 ?tab=plans（会员套餐编排），支持 productId 深链回填
 */
const productsSearchSchema = z.object({
  tab: z.enum(['plans', 'products']).optional().catch(undefined),
  productId: z.coerce.number().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/products/')({
  validateSearch: productsSearchSchema,
  component: ProductsAndPlansHub,
})
