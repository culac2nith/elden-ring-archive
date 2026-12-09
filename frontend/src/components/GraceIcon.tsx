import graceSprite from '../art/site-of-grace.png';
export {graceSprite};

interface GraceIconProps {unlocked:boolean;size?:number;highlight?:boolean}
export function GraceIcon({unlocked,size=24,highlight=false}:GraceIconProps){
  return <img src={graceSprite} alt="" aria-hidden="true" draggable={false} width={size} height={size}
    className={'grace-icon'+(unlocked?'':' is-unlit')+(highlight?' is-origin':'')}/>;
}
