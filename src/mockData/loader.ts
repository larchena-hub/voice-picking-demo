import cartonsData from './cartons.json'
import itemsData from './items.json'
import locationsData from './locations.json'
import ordersData from './orders.json'
import pickTasksData from './pickTasks.json'
import type {
  Carton,
  Item,
  ItemLocation,
  Order,
  PickTask,
  PickTaskWithDetails,
} from './types'

const items = itemsData as Item[]
const locations = locationsData as ItemLocation[]
const cartons = cartonsData as Carton[]
const orders = ordersData as Order[]
const pickTasks = pickTasksData as PickTask[]

const itemsById = new Map(items.map((item) => [item.item_id, item]))
const locationsById = new Map(locations.map((location) => [location.location_id, location]))

export function getAllOrders(): Order[] {
  return orders
}

export function getOrder(orderId: string): Order | undefined {
  return orders.find((order) => order.order_id === orderId)
}

export function getCarton(cartonId: string): Carton | undefined {
  return cartons.find((carton) => carton.carton_id === cartonId)
}

export function getCartonForOrder(orderId: string): Carton | undefined {
  return cartons.find((carton) => carton.order_id === orderId)
}

export function getItem(itemId: string): Item | undefined {
  return itemsById.get(itemId)
}

export function getLocation(locationId: string): ItemLocation | undefined {
  return locationsById.get(locationId)
}

export function getTasksForOrder(orderId: string): PickTask[] {
  return pickTasks.filter((task) => task.order_id === orderId)
}

export function getNextPendingTask(orderId: string): PickTask | undefined {
  return pickTasks.find(
    (task) => task.order_id === orderId && task.status === 'pending',
  )
}

export function enrichTask(task: PickTask): PickTaskWithDetails | undefined {
  const item = getItem(task.item_id)
  const location = getLocation(task.location_id)

  if (!item || !location) {
    return undefined
  }

  return { ...task, item, location }
}

export function getNextPendingTaskWithDetails(
  orderId: string,
): PickTaskWithDetails | undefined {
  const task = getNextPendingTask(orderId)
  return task ? enrichTask(task) : undefined
}

export function formatLocationLabel(location: ItemLocation): string {
  return `Aisle ${location.aisle}, Bin ${location.bin}`
}
