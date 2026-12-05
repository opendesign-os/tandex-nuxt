import { datetimeFormats, numberFormats } from './formats'

export default defineI18nConfig(() => ({ fallbackLocale: 'en-US', numberFormats, datetimeFormats }))
