import {Axe, BookOpen, BookOpenCheck, Castle, CircleDot, Crown, Diamond, Flame, FlaskConical, Gem, Ghost, KeyRound, Landmark, Layers3, MapPin, ScrollText, Shield, Sparkles, Sprout, Sword, Swords, Trophy, Users, WandSparkles, type LucideIcon} from 'lucide-react';
const icons:Record<string,LucideIcon>={
  all:Layers3,quest:Users,dungeon:Castle,material:Gem,boss:Swords,grace:Flame,weapon:Sword,shield:Shield,armor:Landmark,
  talisman:Diamond,ash:Axe,spirit:Ghost,sorcery:WandSparkles,incantation:Sparkles,tear:FlaskConical,cookbook:ScrollText,key:KeyRound,
  legendary_weapons:Sword,legendary_ashes:Ghost,legendary_spells:BookOpen,legendary_talismans:Diamond,ending:Crown,progression:Sprout,
  achievements:Trophy,location:MapPin,record:BookOpenCheck,
};
export function CatalogGlyph({kind,size=17}:{kind:string;size?:number}){const Icon=icons[kind]??CircleDot;return <Icon size={size} strokeWidth={1.65} aria-hidden="true"/>}
