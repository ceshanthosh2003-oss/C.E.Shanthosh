const paths = {
  upload:<path d="M12 16V3m-5 5 5-5 5 5M3 14v6a1 1 0 001 1h16a1 1 0 001-1v-6"/>,
  back:<path d="M21 12H3m8 8-8-8 8-8"/>,
  upRight:<path d="M4 20 20 4M5 4h15v15"/>,
  eye:<><path d="M1 12Q12 -3 23 12Q12 27 1 12Z"/><circle cx="12" cy="12" r="4"/></>,
  download:<path d="M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"/>,
  chat:<><path d="M20 15a8 8 0 0 0 1.5-5C21 1 4 0 2.5 10a9 9 0 0 0 2 6l-1 5 5-2c3 1 8.5 0 11.5-4z"/><path d="M7 11h.2m4.8 0h.2m4.8 0h.2" strokeWidth="2.6"/></>,
  rotate:<><path d="M20 8a9 9 0 0 0-16 0M4 16a9 9 0 0 0 16 0M15 8h5V3M9 16H4v5"/></>,
  sun: <><circle cx="12" cy="12" r="4.45"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.3 4.3l2.1 2.1m11.2 11.2 2.1 2.1M4.3 19.7l2.1-2.1M17.6 6.4l2.1-2.1"/></>,
  moon:<path d="M20.9 14.5A9.4 9.4 0 019.5 3.1a9.4 9.4 0 1011.4 11.4Z"/>,
  menu:<path d="M2 8h20M2 16h20"/>,
  close:<path d="M4 4l16 16M4 20 20 4"/>,
  down:<path d="M12 2.5v18M4 13l8 8 8-8"/>,
  angle:<path d="M4 4l16 16M5 20h15V5"/>,
  arrow:<path d="M3 12h18M13 4l8 8-8 8"/>,
  play:<path d="M6 4.5Q6 2.7 7.6 3.7L20 11Q21.8 12 20 13L7.6 20.3Q6 21.3 6 19.5Z" stroke="none" fill="currentColor"/>,
  pause:<path d="M8.5 5v14m7-14v14" strokeWidth="3"/>,
  globe:<><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.4" ry="10"/><path d="M2 12h20"/></>,
  plus:<path d="M4 12h16M12 4v16"/>,
  print:<path d="M6 7V2h12v5M6 17H2V7h20v10h-4M6 13h12v9H6zM17 10h1"/>,
  replay:<path d="M3 4v6h6M3.5 10a9 9 0 119 11 9 9 0 01-8.1-5"/>,
  copy:<path d="M9 8h12v14H9zM5 17H3V2h12v2"/>,
}
export function Icon({name,size=20}:{name:keyof typeof paths, size?:number}){
  return <svg width={size} height={size} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

export function Strand(){
  return <svg width="46" height="22" aria-hidden="true" viewBox="0 0 46 22" fill="none" stroke="currentColor" strokeLinecap="round">
    <path d="M1 3C10 3 13 19 23 19S36 3 45 3M1 19C10 19 13 3 23 3S36 19 45 19" strokeWidth="1.6"/>
    <path d="M3 6v10m4-8v6m10-6v6m4-8v10m4-10v10m4-8v6m10-6v6m4-8v10" opacity=".68"/>
  </svg>
}
