const languageKey='resonance-language';
const requested=new URLSearchParams(location.search).get('lang');
let language='pt';
try{if(localStorage.getItem(languageKey)==='en')language='en';}catch{}
if(['pt','en'].includes(requested)){
  language=requested;
  try{localStorage.setItem(languageKey,language);}catch{}
}
const inEnglish=language==='en';
const uiLocale=inEnglish?'en-GB':'pt-BR';
const decimalMark=inEnglish?'.':',';
function translatedText(text){
  const key=text.trim();
  const value=englishCopy[key]??englishCopy[key.replaceAll('&','&amp;')];
  return typeof value==='string'?text.replace(key,()=>value):text;
}
// Only static template fragments are translated. Values and markup stay intact.
function translateCopy(fragment){
  if(!inEnglish)return fragment;
  return fragment.replace(/(aria-label|title|placeholder)="([^"]+)"/g,
    (_,k,v)=>k+'="'+translatedText(v)+'"').split(/([<>])/).map(translatedText).join('');
}
document.documentElement.lang=uiLocale;
if(inEnglish){
  const walker=document.createTreeWalker(document,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const node=walker.currentNode;
    if(!node.parentElement.closest('script,style'))node.data=translatedText(node.data);
  }
  for(const attr of ['aria-label','title','placeholder','alt','content']){
    for(const el of document.querySelectorAll('['+attr+']'))
      el.setAttribute(attr,translatedText(el.getAttribute(attr)));
  }
}
function languageLinks(){
  for(const link of document.querySelectorAll('#languages a')){
    const url=new URL(location.href);
    url.searchParams.set('lang',link.hreflang);
    link.href=url.href;
    link.onclick=e=>{if(link.hreflang===language)e.preventDefault();};
    if(link.hreflang===language)link.setAttribute('aria-current','true');
  }
}
languageLinks();
window.addEventListener('hashchange',languageLinks);
