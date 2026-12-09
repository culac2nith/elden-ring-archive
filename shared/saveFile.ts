/** A manually chosen backup uses the same format and character identity as its original. */
export function importSaveType(name:string):'co2'|'sl2'|null{
  const ext=/\.(co2|sl2)(?:\.bak)?$/i.exec(name)?.[1].toLowerCase();
  return ext==='co2'||ext==='sl2'?ext:null;
}
