// Runs inline in <head> before first paint so the saved theme never flashes.
// Kept free of React imports so the server layout can import it.
export const THEME_KEY = "theme";

export const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem("${THEME_KEY}")||"dark";var d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var e=document.documentElement;e.classList.toggle("dark",d);e.classList.toggle("theme-blue",p==="blue");e.style.colorScheme=d?"dark":"light"}catch(_){}})()`;
