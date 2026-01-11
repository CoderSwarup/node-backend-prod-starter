import { Context } from '../core/Context.js'

export interface AppModule {
  name: string
  dependencies?: string[]
  initialize(context: Context): Promise<void>
  onShutdown?(): Promise<void>
}
