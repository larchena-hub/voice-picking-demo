export type PickTaskStatus = 'pending' | 'in_progress' | 'complete' | 'exception'

export interface Item {
  item_id: string
  sku: string
  description: string
  category: string
}

export interface ItemLocation {
  location_id: string
  aisle: string
  bin: string
  item_id: string
}

export interface Carton {
  carton_id: string
  carton_type: string
  order_id: string
}

export interface OrderLine {
  item_id: string
  expected_quantity: number
}

export interface Order {
  order_id: string
  items: OrderLine[]
  carton_id: string
}

export interface PickTask {
  task_id: string
  order_id: string
  item_id: string
  location_id: string
  expected_quantity: number
  status: PickTaskStatus
}

export interface PickTaskWithDetails extends PickTask {
  item: Item
  location: ItemLocation
}
