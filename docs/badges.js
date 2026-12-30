import {legacyTrait} from './strength.js?v=spirits31'
import {shields1} from './shields1.js'
import {shields2} from './shields2.js'
import {shields3} from './shields3.js'
import {shields4} from './shields4.js'

// Club IDs are also fixture and save keys. Keep this order stable.
const labels=[
  ["巴黎圣日耳曼", "巴黎"],
  ["拜仁慕尼黑", "拜仁"],
  ["皇家马德里", "皇马"],
  ["利物浦", "利物浦"],
  ["国际米兰", "国米"],
  ["曼城", "曼城"],
  ["阿森纳", "阿森纳"],
  ["巴塞罗那", "巴萨"],
  ["马德里竞技", "马竞"],
  ["多特蒙德", "多特"],
  ["罗马", "罗马"],
  ["葡萄牙体育", "葡体"],
  ["阿斯顿维拉", "维拉"],
  ["波尔图", "波尔图"],
  ["曼联", "曼联"],
  ["布鲁日", "布鲁日"],
  ["皇家贝蒂斯", "贝蒂斯"],
  ["埃因霍温", "埃因霍温"],
  ["费耶诺德", "费耶诺德"],
  ["里尔", "里尔"],
  ["博德闪耀", "博德闪耀"],
  ["那不勒斯", "那不勒斯"],
  ["莱比锡", "莱比锡"],
  ["比利亚雷亚尔", "黄潜"],
  ["费内巴切", "费内巴切"],
  ["顿涅茨克矿工", "矿工"],
  ["加拉塔萨雷", "加拉塔萨雷"],
  ["布拉格斯拉维亚", "布拉格"],
  ["布拉迪斯拉发", "布拉迪"],
  ["斯图加特", "斯图加特"],
  ["雅典 AEK", "雅典"],
  ["林茨 LASK", "林茨"],
  ["科莫", "科莫"],
  ["朗斯", "朗斯"],
  ["维京", "维京"],
  ["萨巴赫", "萨巴赫"]
]
export const clubs=labels.map(([title,short],id)=>[null,title,legacyTrait(id),short])
const art=[...shields1,...shields2,...shields3,...shields4]
const icons=art.map((body,id)=>`<svg class="crest" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false"><title>${labels[id][0]}</title>${body}</svg>`)
export const crest=id=>icons[id]
