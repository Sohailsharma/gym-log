// Myocardium says which look to use (?look=dark or ?look=wine during a workout). In Myocardium's panel the page drops its own small title line.
{const look=new URLSearchParams(location.search).get('look'),bg={dark:'#3a2c34',wine:'#48212E'}[look];
if(bg){document.documentElement.dataset.theme=look;document.querySelector('meta[name=theme-color]').content=bg}
if(self!==top)document.documentElement.classList.add('in-form')}
