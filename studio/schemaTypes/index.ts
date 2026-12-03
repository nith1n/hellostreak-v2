import {headerFooterTypes} from './headerFooter'
import {home} from './home'
import {page} from './page'
import {widgetTypes} from './widgets'

export const schemaTypes = [home, page, ...headerFooterTypes, ...widgetTypes]
