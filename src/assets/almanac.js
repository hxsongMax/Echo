// All dates are civil dates. UTC arithmetic avoids shifts from device time zones and DST.
const {holiday,solarTerm}=(()=>{
 const fixed={101:'元旦',312:'植树节',423:'世界读书日',501:'劳动节',504:'青年节',601:'儿童节',910:'教师节',1001:'国庆节',1224:'平安夜',1225:'圣诞节',1231:'跨年夜'}
 const lunar={101:'春节',115:'元宵节',202:'龙抬头',505:'端午节',707:'七夕',815:'中秋节',909:'重阳节',1208:'腊八节',1223:'小年'}
 const terms='小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(' ')
 const firstDay=[4,19,3,18,4,19,4,19,4,20,4,20,6,22,6,22,6,22,7,22,6,21,6,21]
 // Calculated offline for 1901–2100. Each year uses 12 base64 digits, low bits first.
 // ChineseLunisolarCalendar: zero-based day of New Year, leap month slot and month lengths.
 // Solar terms: apparent solar longitude (VSOP87, nutation and aberration) at 15° steps,
 // Beijing civil time. Each 2-bit offset is relative to that term's earliest day.
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
 const data=
  'xgUHappqmqqamQpOqpquqqqqcmSWq+6u6uqquwSGrqlplZqWiwmKappqmqqaYlVVqpqqqqqqrgaFq+6u6uqqgQWLrqlplZqWVjUXappqmqqaogUHqpqqqqqq'+ // 1901–1910
  'dXJbq+6u6uqqwQJLrqlplZqVkwSKWppqmaqaZ2qUappqqqqqsQrCq6ququqqhwaFqqlplZpVWTaLWpppmaqapQqNappqqqqafokdq6ququqqygkOqqlplZpV'+ // 1911–1920
  'mQJNWplpmaqWbWTaappqqqqaugVKqpququqqjgtCqqlplZpVXVtVWplpmaqWrA1GappqmqqagQqOqpququqqWjkeqqlplZVVogkOWplplZqWdnJNappqmqqa'+ // 1921–1930
  'vwKFqpquqqqqkwVKqqlZlZVVZmtSWplplZqWsgWLappqmqqaiA1GqpqqqqqqXUyOqqlZlZVVpQSHWplplZqWe4kWappqmqqaxwkKqpqqqqqqmwKFqqlZlZVV'+ // 1931–1940
  'a3WKWplplZqWtQrKappqmqqajgaFqpqqqqqqYVVbqqVZlZVVrApLWplplZpVgQSLWppqmaqaVzkaappqqqqqoQlKqmVZVZVVcYLVVplplZpVvgNFWplpmaqa'+ // 1941–1950
  'kQrKappqqqqqamqVqmVZVZVVsgsFVplplZpVhQpNWplpmaqWXkSdappqmqqaqgSNqWVZVZVVeZlKVplplZpVwwlKWplplZqWmgVFappqmqqabXtKqVVZVVVV'+ // 1951–1960
  'tQ1KVplZlZVVjg0GWplplZqWYVpOappqmqqarQpOqVVZVVVVggSGVplZlZVVU0lMWplplZqWnwmKappqmqqadoWVqVVVVVVVvgaFVplZlZVVkQaLWplplZqW'+ // 1961–1970
  'amUXappqmqqatgULqVVVVVVVhQJLVpVZlZVVW1SWWplplZqWpwSKappqmaqae5qUqVUVVVVVwQrCVpVZVZVVlQbFWplplZpWbXaLapppmaqauQqNqVUVVVVV'+ // 1971–1980
  'jgkNVpVZVZVVYVJdWplplZpVrQJNWplpmaqagbTaaVUVRVVVygVKVlVZVZVVngtCVplplZpVcXtFWplplaqWvQ1GaVUVRVVFkQqOVVVZVVVVamkeVplZlZpV'+ // 1981–1990
  'tgkOWplplZqWigJNaVUVRVVFWkVKVUVZVVVVowVKVplZlZVVep1UWplplZqWxgWDaVUVRVVFlQ1GVUVVVVVVbWyWVplZlZVVuQSHWplplZqWjwkGaVUVRVVF'+ // 1991–2000
  'X1KVVUVVVVVVqwKFVplZlZVVfwWKWplplZqWVjWVaVUVRVVFngaFVUVVVVVVcYVbVpVZVZVVwApLWplplZqWlQSLaVUVRFVFZ2kaVUUVVVVVsQlKVpVZVZVV'+ // 2001–2010
  'hQLFWplplZpWWVrKaVUURFVFoQtKVUUVRVVVeqqVVpVZVZVVxg0FWplplZpVmQpNWVQURFVFbnSdFUUVRVVVugSNVlVZVZVVjQlMVplZlZpVYlLVWVQUQEVF'+ // 2011–2020
  'qgVFFUUVRVVFfQtKVVVZVVVVVjsVVplZlZpVog0GWVQUQEVBcXpOFUUVRVVFvQJHVUVVVVVVkwSGVplZlZVVZ2lMWVQUQEVBrwqMFUUVRVVFhgWFVUVVVVVV'+ // 2021–2030
  'Wk1KVplZlZVVpQaLWVQUQEVBesUXFUUVRVVFxgULVUVVVVVVmQJLVpVZVZVVb3SaWVQUQEVBtwSKFUUVRVVFiwqEVUVVVVVVX2WFVpVZVZVVqQrFWVQUQEVB'+ // 2031–2040
  'fgaLFUUURFVFVjUbVUUVVVVVogkNVpVZVZVVdYJdWVQUQEUBvQJNFUQURFVFkQVKVUUVRVVVZWrUVpVZVZVVsgtEWVQEQEUAgQtFBUQUQEVFWkqNFUUVRVVV'+ // 2041–2050
  'pQyOVVVZVVVVfpkeVVQEQEUAxgkOBUQUQEVFmgJNFUUVRVVVbnVKVVVVVVVVtwVKVVQEQEUAig1EBUQUQEVBXV1GFUUVRVVFqQVHVVVVVVVVgQSHVVQEQEAA'+ // 2051–2060
  'U0kOBUQUQEVBnwkGFUUVRVVFc4KVVUVVVVVVvwKFVVQEQEAAjwWKBUQUQEVBZmWVFUUVRVVFsgaFVUVVVVVVhQZLVVAEAEAAWlSXBUQUQEVBpgSLFUUURFVF'+ // 2061–2070
  'eZlaVUVVVVVVxQlKVVAEAEAAlQLFBUQUQEUBaXrKFUUURFVFtQtKVUUVRVVVjgqFVVAEAEAAXVpLBUQUQEUBqQpNFUQUQFVFggSNVUUVRVVVVUlcVVAEAEAA'+ // 2071–2080
  'nglMBUQEQEUAcoTZFUQUQEVFvgVFFUUVRVVVkQtKVBAEAAAAZmsVAUQEQEUAsg0GBUQUQEVFhQpOFUUVRVVVXlSOVBAAAAAAowiGAUQEQEUAd5lMBUQUQEVB'+ // 2081–2090
  'wwqEFUUVRVVFlwWFVBAAAAAAan1KAUQEQEAAtgaLBUQUQEVBjgUHFUUVRVVFYVJXVAAAAAAAqQRLAUQEAEAAfwiKBUQUQEVBUzmUFUUVRVVFnwqEVUVVVVVV' // 2091–2100
 const digit=i=>alphabet.indexOf(data[i])
 function lunarHoliday(y,m,d){
  if(y<1901||y>2100)return ''
  const day=Date.UTC(y,m-1,d)
  for(let a=y;a>=Math.max(y-1,1901);a--){
   let i=(a-1901)*12
   let n=(day-Date.UTC(a,0,1))/86400000-digit(i)
   if(n===-1)return '除夕' // Both 29- and 30-day final months.
   if(n<0)continue
   let leap=digit(i+1)&15
   let bits=(digit(i+1)>>4)|(digit(i+2)<<2)|(digit(i+3)<<8)
   for(let slot=1;slot<=(leap?13:12);slot++,bits>>=1){
    let length=29+(bits&1)
    if(n<length){
     if(slot===leap)return ''
     let month=leap&&slot>leap?slot-1:slot
     return lunar[100*month+n+1]||''
    }
    n-=length
   }
  }
  return ''
 }
 function holiday(date){
  const [y,m,d]=date.split('-').map(Number)
  let festival=lunarHoliday(y,m,d)
  if(festival)return festival
  if(new Date(Date.UTC(y,m-1,d)).getUTCDay()===0){
   if(m===5&&d>=8&&d<=14)return '母亲节'
   if(m===6&&d>=15&&d<=21)return '父亲节'
  }
  return fixed[100*m+d]||''
 }
 function solarTerm(date){
  const [y,m,d]=date.split('-').map(Number)
  if(y<1901||y>2100)return ''
  const k=(m-1)*2+Number(d>15)
  const shift=digit((y-1901)*12+4+Math.floor(k/3))>>(k%3*2)&3
  return d===firstDay[k]+shift?terms[k]:''
 }
 return {holiday,solarTerm}
})()
