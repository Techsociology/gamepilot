import React, { createContext, useContext, useEffect, useState } from 'react'
type Theme='light'|'dark'
const Ctx=createContext<{theme:Theme; toggle:()=>void}>(null as any)
export const useTheme=()=>useContext(Ctx)
export function ThemeProvider({children}:{children:React.ReactNode}){
  const [theme,setTheme]=useState<Theme>(()=>{
    const s=localStorage.getItem('gp_theme') as Theme|null
    if(s) return s
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark':'light'
  })
  useEffect(()=>{ document.documentElement.setAttribute('data-theme', theme); localStorage.setItem('gp_theme', theme) },[theme])
  const toggle=()=> setTheme(t=> t==='dark'?'light':'dark')
  return <Ctx.Provider value={{theme,toggle}}>{children}</Ctx.Provider>
}
