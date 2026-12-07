import {headerFooterTypes} from './headerFooter'
import {codePageTypes} from './codePages'
import {page} from './page'
import {widgetTypes} from './widgets'

export const schemaTypes = [...codePageTypes, page, ...headerFooterTypes, ...widgetTypes]
