// A CSS rotation changes hit testing, but viewport units and media queries still
// measure the browser window. Resolve the game's existing rules in field space.
function logicalStyles() {
  const media = []
  function visit(rules) {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule) {
        const query = rule.media.mediaText
        if (/orientation|aspect-ratio|width|height/.test(query)) {
          media.push({list:rule.media, query})
        }
        visit(rule.cssRules)
      } else if (rule instanceof CSSStyleRule) {
        const css = rule.style.cssText
        if (/\dv[wh]\b/.test(css)) {
          rule.style.cssText = css.replace(/(\d*\.?\d+)v([wh])\b/g,
            (_, n, axis) => 'calc(' + n + ' * var(--game-v' + axis + '))')
        }
      }
    }
  }
  for (const sheet of document.styleSheets) {
    if (!sheet.href) continue
    const url=new URL(sheet.href)
    if (url.origin!==location.origin || !/\/(style|league|moves|shootout|grounds|strength|scouting|progress|difficulty|awakening|item-demo|item-hud|clip|mobile|mobile-cup|work-picker|results|friend-lobby|panel-fit|book-fit|friends-fit|match-fit)\.css$/.test(url.pathname)) continue
    // A missing or redirected optional stylesheet can be opaque to CSSOM.
    let rules
    try { rules=sheet.cssRules } catch { continue }
    visit(rules)
  }
  return (w,h) => {
    for (const {list,query} of media) {
      // Substitute only dimensional conditions. Pointer/hover settings and all
      // other media features remain evaluated by the browser.
      const logical = query.replace(/\(orientation:\s*(portrait|landscape)\)|\((min|max)-(width|height|aspect-ratio):\s*([\d.]+)(?:px|\s*\/\s*([\d.]+))\)/g,
        (_, orientation, bound, axis, n, denominator) => {
          const value = axis==='width' ? w : axis==='height' ? h : w/h
          const limit = n/(denominator||1)
          const matches = orientation ? (w>h)===(orientation==='landscape')
            : bound==='min' ? value>=limit : value<=limit
          return matches ? '(min-width: 0px)' : '(max-width: 0px)'
        })
      if (list.mediaText!==logical) list.mediaText=logical
    }
  }
}

const field=()=>document.getElementById('field')

// A narrow browser window is still a keyboard game. Keep touch controls on
// phones and tablets, including iPadOS when it requests a desktop website.
const touch=navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches
const phone=/iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent)||navigator.userAgentData?.mobile===true
const tablet=/iPad|Android/i.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1&&/Mobile|Version\/.*Safari/.test(navigator.userAgent))
const smallTouchScreen=matchMedia('(pointer:coarse) and (hover:none)').matches&&
  !matchMedia('(any-pointer:fine)').matches&&Math.min(screen.width,screen.height)<=600
export const touchControls=touch&&(phone||tablet||smallTouchScreen)

export function gamePoint(clientX,clientY) {
  const root=field(), box=root.getBoundingClientRect()
  return root.dataset.layout==='rotated'
    ? {x:clientY-box.top, y:box.right-clientX}
    : {x:clientX-box.left, y:clientY-box.top}
}

export function gameRect(element) {
  const root=field(), box=element.getBoundingClientRect(), frame=root.getBoundingClientRect()
  const rotated=root.dataset.layout==='rotated'
  const left=rotated ? box.top-frame.top : box.left-frame.left
  const top=rotated ? frame.right-box.right : box.top-frame.top
  const width=rotated ? box.height : box.width
  const height=rotated ? box.width : box.height
  return {left,top,width,height,right:left+width,bottom:top+height}
}

export function setupViewport(onResize) {
  const viewport=window.visualViewport
  const root=field(), style=document.documentElement.style
  const mobile=touchControls && (phone || Math.min(screen.width,screen.height)<=600)
  const applyStyles=mobile ? logicalStyles() : null
  let pending=0, settled=0, layoutDirty=true, prevWidth, prevHeight
  function measure() {
    pending=0
    const width=viewport?.width || innerWidth, height=viewport?.height || innerHeight
    const rotate=mobile && height>width
    const w=rotate ? height : width, h=rotate ? width : height
    root.style.setProperty('--view-x',(viewport?.offsetLeft||0)+'px')
    root.style.setProperty('--view-y',(viewport?.offsetTop||0)+'px')
    // A scroll can move the viewport without changing the pitch geometry.
    // A true resize or orientation change must still remeasure safe insets.
    if(!layoutDirty&&prevWidth===width&&prevHeight===height)return
    layoutDirty=false;prevWidth=width;prevHeight=height
    root.dataset.layout=rotate ? 'rotated' : 'native'
    root.toggleAttribute('data-compact',w>h && h<=560)
    root.style.setProperty('--game-width',w+'px')
    root.style.setProperty('--game-height',h+'px')
    if (applyStyles) {
      style.setProperty('--game-vw',(w/100)+'px')
      style.setProperty('--game-vh',(h/100)+'px')
      applyStyles(w,h)
    }
    onResize()
  }
  function schedule(event) {
    if(event?.type!=='scroll'){
      layoutDirty=true
      // Safari may coalesce resize events or suspend an animation frame while
      // its toolbars are moving. Re-read the settled viewport independently.
      clearTimeout(settled)
      settled=setTimeout(()=>{
        if(pending)cancelAnimationFrame(pending)
        layoutDirty=true
        measure()
      },220)
    }
    if (!pending) pending=requestAnimationFrame(measure)
  }
  window.addEventListener('resize',schedule)
  window.addEventListener('orientationchange',schedule)
  window.addEventListener('pageshow',schedule)
  viewport?.addEventListener('resize',schedule)
  viewport?.addEventListener('scroll',schedule)
  measure()
}
