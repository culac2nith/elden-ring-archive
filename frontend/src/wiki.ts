import index from '../../data/wikiLinks.json' with {type:'json'};

// Use known article titles, never a URL derived from the user's search or save.
export interface WikiSupplement {
  page?: string;
  section?: string;
  photo?: string;
  helper?: string;
  related?: string[];
}
const titles: Record<string, string> = index.bwiki;
const articles: Record<string, WikiSupplement> = index.supplements;
const bosses: Record<string, string> = index.atlas;
const path = (title:string) => encodeURIComponent(title.replaceAll(' ', '_'));
const eldenpedia = 'https://eldenring.wiki.gg';

// An atlas encounter may use a different flag or a different name from the journal.
export function wikiKey(id:string) {
  return Object.hasOwn(bosses,id) ? bosses[id] : id;
}

export function wikiReference(id:string) {
  const key = wikiKey(id);
  if(Object.hasOwn(titles,key)) {
    const title = titles[key];
    return {title, href:'https://wiki.biligame.com/eldenring/'+path(title)};
  }
  if(Object.hasOwn(articles,key)) return {article:articles[key]};
}

export function wikiSources({page,section,photo,helper}:WikiSupplement) {
  const file = photo && path(photo);
  return {
    original: eldenpedia+'/wiki/'+path(page ?? 'Sites of Grace').replaceAll('%2F','/')+
      (section ? '#'+encodeURIComponent(section) : ''),
    photo: file && eldenpedia+'/images/thumb/'+file+'/400px-'+file,
    credit: file && eldenpedia+'/wiki/File:'+file,
    helper: helper && 'https://eldenring-helper.woofy.blog/zh-CN/'+helper+'/',
  };
}
