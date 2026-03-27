"use client";
import { useEffect, useState } from 'react';
import { LayoutGrid, BookOpen, Map as MapIcon, Compass, Activity, ArrowUpRight, Search, MapPin, Heart, ArrowLeft, Crosshair, Smartphone, X } from 'lucide-react';

// 🕌 MANGALURU MOSQUE DATABASE
const mangaluruMosques = [
  { id: 1, name: "Zeenath Baksh Juma Masjid", lat: 12.8631, lng: 74.8372, area: "Bunder" },
  { id: 2, name: "Kudroli Jamia Masjid", lat: 12.8765, lng: 74.8354, area: "Kudroli" },
  { id: 3, name: "Ullal Dargah Mosque", lat: 12.8024, lng: 74.8541, area: "Ullal" },
  { id: 4, name: "Masjid Taqwa", lat: 12.8712, lng: 74.8456, area: "Pumpwell" }
];

const dailyDuas = [
  { title: "Waking Up", arabic: "اَلْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", meaning: "All praise is for Allah who gave us life after having taken it from us." },
  { title: "Leaving Home", arabic: "بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", meaning: "In the name of Allah, I place my trust in Allah." },
  { title: "Entering Mosque", arabic: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ", meaning: "O Allah, open the doors of Your mercy for me." }
];

// 📐 MATH & FORMATTING
function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2); 
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))); 
}

function getQiblaBearing(userLat: number, userLng: number) {
  const PI = Math.PI;
  const latK = 21.422487 * (PI / 180.0);
  const lngK = 39.826206 * (PI / 180.0);
  const phi = userLat * (PI / 180.0);
  const lambda = userLng * (PI / 180.0);
  const y = Math.sin(lngK - lambda);
  const x = Math.cos(phi) * Math.tan(latK) - Math.sin(phi) * Math.cos(lngK - lambda);
  return ((Math.atan2(y, x) * (180.0 / PI)) + 360.0) % 360.0;
}

function format12Hour(time24: string) {
  if (!time24) return "";
  const [h, m] = time24.split(':');
  let hours = parseInt(h, 10);
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${m} ${ampm}`;
}

export default function WebApp() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [prayerTimes, setPrayerTimes] = useState<any>(null);
  const [nextPrayer, setNextPrayer] = useState<any>(null);
  const [nearestMosque, setNearestMosque] = useState<any>(null);
  const [distance, setDistance] = useState<string>("");
  const [locating, setLocating] = useState(false);
  const [surahs, setSurahs] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [isReading, setIsReading] = useState(false);
  const [activeSurahData, setActiveSurahData] = useState<any>(null);
  const [readingLoading, setReadingLoading] = useState(false);
  const [qiblaBearing, setQiblaBearing] = useState<number | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [qiblaLocating, setQiblaLocating] = useState(false);
  const [compassActive, setCompassActive] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  useEffect(() => {
    fetch('https://api.aladhan.com/v1/timingsByCity?city=Mangalore&country=India&method=1')
      .then(res => res.json())
      .then(data => {
        const timings = data.data.timings;
        setPrayerTimes(timings);
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        const schedule = [
          { name: 'Fajr', time: timings.Fajr },
          { name: 'Dhuhr', time: timings.Dhuhr },
          { name: 'Asr', time: timings.Asr },
          { name: 'Maghrib', time: timings.Maghrib },
          { name: 'Isha', time: timings.Isha },
        ];
        let upcoming = schedule[0];
        for (let p of schedule) {
          const [h, m] = p.time.split(':');
          if ((parseInt(h) * 60 + parseInt(m)) > currentMinutes) { upcoming = p; break; }
        }
        const formatted = format12Hour(upcoming.time);
        setNextPrayer({ name: upcoming.name, time: formatted.split(' ')[0], ampm: formatted.split(' ')[1] });
      });
    fetch('https://api.alquran.cloud/v1/surah').then(res => res.json()).then(data => { setSurahs(data.data); setLibraryLoading(false); });
  }, []);

  const findNearestMosque = () => {
    setLocating(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        let closest = mangaluruMosques[0]; let min = 9999;
        mangaluruMosques.forEach(m => {
          const d = getDistanceFromLatLonInKm(pos.coords.latitude, pos.coords.longitude, m.lat, m.lng);
          if (d < min) { min = d; closest = m; }
        });
        setNearestMosque(closest); setDistance(min.toFixed(1)); setLocating(false);
      }, () => { setLocating(false); });
    }
  };

  const calculateQibla = () => {
    setQiblaLocating(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setQiblaBearing(getQiblaBearing(pos.coords.latitude, pos.coords.longitude));
        setQiblaLocating(false);
      }, () => { setQiblaLocating(false); });
    }
  };

  const activateLiveCompass = () => {
    if (typeof window !== "undefined" && (window as any).DeviceOrientationEvent) {
      if (typeof (window as any).DeviceOrientationEvent.requestPermission === 'function') {
        (window as any).DeviceOrientationEvent.requestPermission().then((s: string) => { 
          if (s === 'granted') { window.addEventListener('deviceorientation', e => setDeviceHeading(e.webkitCompassHeading || Math.abs((e.alpha || 0) - 360))); setCompassActive(true); } 
        });
      } else { 
        window.addEventListener('deviceorientationabsolute', e => setDeviceHeading(e.webkitCompassHeading || Math.abs((e.alpha || 0) - 360))); 
        setCompassActive(true); 
      }
    }
  };

  const openSurah = async (n: number) => {
    setIsReading(true); setReadingLoading(true);
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${n}/quran-uthmani`);
      const data = await res.json();
      const initial = data.data.ayahs.map((a: any) => ({ ...a, text: (a.numberInSurah === 1 && n !== 1 && n !== 9) ? a.text.replace('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ', '') : a.text, englishTranslation: "Translating..." }));
      setActiveSurahData({ ...data.data, ayahs: initial }); setReadingLoading(false);
      fetch(`https://api.alquran.cloud/v1/surah/${n}/en.sahih`).then(r => r.json()).then(d => {
        setActiveSurahData((p: any) => ({ ...p, ayahs: p.ayahs.map((a: any, i: number) => ({ ...a, englishTranslation: d.data.ayahs[i].text })) }));
      });
    } catch (e) { setReadingLoading(false); }
  };

  const filteredSurahs = surahs.filter(s => s.englishName.toLowerCase().includes(searchQuery.toLowerCase()) || s.englishNameTranslation.toLowerCase().includes(searchQuery.toLowerCase()));
  const compassRotation = qiblaBearing ? (qiblaBearing - deviceHeading) : 0;

  return (
    <div className="min-h-screen bg-[#F4F3EE] flex font-sans text-[#2A3431] selection:bg-[#C9A66B] selection:text-white" suppressHydrationWarning>
      
      {/* 1. SIDEBAR (Premium Desktop) */}
      <aside className="hidden lg:flex flex-col w-[280px] bg-[#0E1512] text-[#E5E3DB] fixed h-full z-10 py-8 px-6">
        <div className="mb-12 flex items-baseline gap-2">
          <div className="w-2 h-2 rounded-full bg-[#C9A66B]"></div>
          <h1 className="text-2xl font-serif tracking-tight text-white">DeenHub.</h1>
        </div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-[#5C6B66] mb-4 ml-2">Main Menu</p>
        <nav className="flex-1 space-y-1">
          <button onClick={() => { setActiveTab('dashboard'); setIsReading(false); }} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${activeTab === 'dashboard' ? 'bg-[#1A2420] text-white border border-[#2A3431]' : 'text-[#8A9994] hover:text-white'}`}>
            <LayoutGrid size={18} className={activeTab === 'dashboard' ? 'text-[#C9A66B]' : ''} /> Overview
          </button>
          <button onClick={() => { setActiveTab('library'); setIsReading(false); }} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${activeTab === 'library' ? 'bg-[#1A2420] text-white border border-[#2A3431]' : 'text-[#8A9994] hover:text-white'}`}>
            <BookOpen size={18} className={activeTab === 'library' ? 'text-[#C9A66B]' : ''} /> Library
          </button>
          <button onClick={() => window.open('https://www.google.com/maps/search/mosques+near+me')} className="w-full flex items-center gap-4 text-[#8A9994] hover:text-white px-4 py-3 rounded-xl font-medium group">
            <MapIcon size={18} className="group-hover:text-[#C9A66B]" /> Mangaluru Map
          </button>
          <button onClick={() => { setActiveTab('qibla'); setIsReading(false); calculateQibla(); }} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${activeTab === 'qibla' ? 'bg-[#1A2420] text-white border border-[#2A3431]' : 'text-[#8A9994] hover:text-white'}`}>
            <Compass size={18} className={activeTab === 'qibla' ? 'text-[#C9A66B]' : ''} /> Qibla Finder
          </button>
        </nav>
        <div className="mt-auto bg-[#1A2420] p-4 rounded-2xl flex items-center gap-4 border border-[#2A3431]">
          <div className="w-10 h-10 rounded-full bg-[#C9A66B] text-[#0E1512] flex items-center justify-center font-bold font-serif">H</div>
          <div><p className="text-sm font-bold text-white">Hisham A.</p><p className="text-xs text-[#5C6B66]">Mangaluru • Pro</p></div>
        </div>
      </aside>

      {/* 2. MOBILE BOTTOM NAV */}
      <nav className="lg:hidden fixed bottom-0 left-0 w-full bg-white/90 backdrop-blur-xl border-t border-[#EAE8E0] z-50 h-20 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
        <div className="flex justify-around items-center h-full px-2">
          <button onClick={() => { setActiveTab('dashboard'); setIsReading(false); }} className={`flex flex-col items-center gap-1 ${activeTab === 'dashboard' ? 'text-[#C9A66B]' : 'text-[#A4AEA9]'}`}><LayoutGrid size={22} /><span className="text-[10px] font-bold uppercase">Home</span></button>
          <button onClick={() => { setActiveTab('library'); setIsReading(false); }} className={`flex flex-col items-center gap-1 ${activeTab === 'library' ? 'text-[#C9A66B]' : 'text-[#A4AEA9]'}`}><BookOpen size={22} /><span className="text-[10px] font-bold uppercase">Library</span></button>
          <button onClick={() => { setActiveTab('qibla'); calculateQibla(); }} className={`flex flex-col items-center gap-1 ${activeTab === 'qibla' ? 'text-[#C9A66B]' : 'text-[#A4AEA9]'}`}><Compass size={22} /><span className="text-[10px] font-bold uppercase">Qibla</span></button>
        </div>
      </nav>

      {/* 3. MAIN WORKSPACE */}
      <main className="flex-1 lg:ml-[280px] p-6 lg:p-12 xl:p-16 flex flex-col min-h-screen max-w-7xl mx-auto w-full pb-32 lg:pb-12">
        
        <header className="flex flex-col md:flex-row md:justify-between md:items-end gap-6 mb-12 lg:mb-16">
          <div>
            <p className="text-sm font-medium text-[#7D8A86] mb-1">{activeTab === 'dashboard' ? 'Ramzan 1447 AH' : activeTab === 'qibla' ? 'Direction' : isReading ? 'Reading' : 'Sacred Texts'}</p>
            <h2 className="text-3xl md:text-4xl font-serif tracking-tight text-[#111A16]">{activeTab === 'dashboard' ? 'Assalamu Alaikum.' : activeTab === 'qibla' ? 'Qibla Finder.' : isReading ? activeSurahData?.englishName : 'Library & Quran.'}</h2>
          </div>
          <div className="flex items-center gap-4">
            {activeTab === 'dashboard' ? (
              <button onClick={findNearestMosque} className="bg-[#111A16] text-white px-6 py-3 rounded-full text-sm font-medium hover:bg-[#2A3431] transition-all flex items-center gap-2 shadow-lg">
                {locating ? <span className="animate-pulse">Locating...</span> : <><MapPin size={16} className="text-[#C9A66B]" /> Find Nearest Mosque</>}
              </button>
            ) : !isReading && activeTab !== 'qibla' && (
              <div className="relative w-full md:w-80 group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A4AEA9]" size={16} />
                <input type="text" placeholder="Search Surahs..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-11 pr-4 py-3 bg-white border border-[#EAE8E0] rounded-full text-sm focus:border-[#C9A66B] outline-none shadow-sm" />
              </div>
            )}
          </div>
        </header>

        {/* 4. BENTO DASHBOARD VIEW */}
        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-in fade-in duration-500">
            {/* Bento Hero */}
            <div className="md:col-span-7 bg-white rounded-[2.5rem] p-8 lg:p-10 border border-[#EAE8E0] shadow-sm relative overflow-hidden flex flex-col justify-between min-h-[320px] group">
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform duration-700"><Compass size={160} /></div>
              <div>
                <div className="flex items-center gap-3 mb-8"><span className="relative flex h-3 w-3"><span className="animate-ping absolute h-full w-full rounded-full bg-[#C9A66B] opacity-75"></span><span className="relative h-3 w-3 rounded-full bg-[#C9A66B]"></span></span><span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7D8A86]">Next Prayer</span></div>
                <div className="flex items-baseline gap-4">
                  <h3 className="text-7xl lg:text-[5.5rem] font-serif leading-none text-[#111A16]">{nextPrayer ? nextPrayer.name : "..."}</h3>
                  <span className="text-2xl text-[#7D8A86] font-light">{nextPrayer ? nextPrayer.time : "--:--"} <span className="text-sm font-bold">{nextPrayer ? nextPrayer.ampm : ""}</span></span>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row justify-between items-center mt-8 pt-8 border-t border-[#F4F3EE] gap-4">
                <p className="text-sm font-medium text-[#5C6B66]">{nearestMosque ? <>📍 <strong>{nearestMosque.name}</strong> • {distance} km</> : "Discover mosques in your vicinity."}</p>
                <button onClick={() => window.open(nearestMosque ? `https://www.google.com/maps/search/?api=1&query=${nearestMosque.lat},${nearestMosque.lng}` : 'https://www.google.com/maps/search/mosques+near+me')} className="flex items-center gap-2 text-sm font-bold text-[#111A16] hover:text-[#C9A66B]">Navigate <ArrowUpRight size={16} /></button>
              </div>
            </div>
            
            {/* Bento Schedule */}
            <div className="md:col-span-5 bg-[#111A16] text-white rounded-[2.5rem] p-8 lg:p-10 shadow-xl flex flex-col">
              <div className="flex justify-between items-center mb-8"><h3 className="font-serif text-xl">City Itinerary</h3><Activity size={18} className="text-[#C9A66B]" /></div>
              <div className="flex-1 flex flex-col justify-between">
                {prayerTimes ? ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map((p, i) => (
                  <div key={p} className={`flex justify-between items-end py-3 border-b border-[#2A3431] last:border-0 ${nextPrayer?.name === p ? 'text-white' : 'text-[#8A9994]'}`}>
                    <div className="flex items-center gap-4"><span className="text-[10px] font-mono opacity-30">0{i+1}</span><span className="text-lg font-medium">{p}</span></div>
                    <span className={`font-serif text-xl ${nextPrayer?.name === p ? 'text-[#C9A66B]' : ''}`}>{format12Hour(prayerTimes[p])}</span>
                  </div>
                )) : <div className="animate-pulse text-[#5C6B66]">Syncing local timings...</div>}
              </div>
            </div>

            {/* Bento Updates */}
            <div className="md:col-span-12 grid grid-cols-1 sm:grid-cols-3 gap-6 mt-4">
              {[{ title: 'Zeenath Baksh', tag: 'Schedule', desc: 'Jummah time updated to 1:30 PM for summer.' },{ title: 'Ullal Dargah', tag: 'Community', desc: 'Annual Urs preparations beginning next week.' },{ title: 'Islamic Center', tag: 'Education', desc: 'New Tajweed classes for university students.' }].map((u, i) => (
                <div key={i} className="bg-white p-6 rounded-2xl border border-[#EAE8E0] hover:border-[#C9A66B] transition-all cursor-pointer group shadow-sm">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-[#C9A66B] mb-2 block">{u.tag}</span>
                  <h4 className="font-serif text-lg mb-1">{u.title}</h4>
                  <p className="text-xs text-[#7D8A86] leading-relaxed group-hover:text-[#5C6B66]">{u.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. LIBRARY VIEW */}
        {activeTab === 'library' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {!isReading ? (
              <>
                <h3 className="font-serif text-2xl mb-8">The Noble Quran</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredSurahs.map(s => (
                    <div key={s.number} onClick={() => openSurah(s.number)} className="bg-white p-5 rounded-2xl border border-[#EAE8E0] hover:border-[#C9A66B] hover:shadow-md cursor-pointer flex justify-between items-center transition-all group active:scale-95">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-[#F4F3EE] group-hover:bg-[#111A16] group-hover:text-[#C9A66B] rounded-xl flex items-center justify-center font-bold text-[#111A16] transition-colors">{s.number}</div>
                        <div><h4 className="font-bold text-[#111A16]">{s.englishName}</h4><p className="text-[10px] text-[#7D8A86] uppercase tracking-wider">{s.englishNameTranslation}</p></div>
                      </div>
                      <div className="text-2xl text-[#C9A66B] font-arabic">{s.name.replace('سُورَةُ ', '')}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="bg-white rounded-[2.5rem] p-8 md:p-12 border border-[#EAE8E0] shadow-sm relative">
                <button onClick={closeReader} className="text-[#7D8A86] hover:text-[#111A16] flex items-center gap-2 mb-12 text-sm font-bold transition-colors"><ArrowLeft size={16}/> Back to Library</button>
                {readingLoading ? <div className="text-center py-20 animate-pulse text-[#7D8A86]">Opening Surah...</div> : (
                  <div className="space-y-16">
                    {activeSurahData?.ayahs.map((a: any) => (
                      <div key={a.numberInSurah} className="border-b border-[#F4F3EE] pb-12 last:border-0">
                        <div className="flex justify-between items-start gap-8 mb-8">
                           <div className="w-8 h-8 rounded-full border border-[#EAE8E0] flex items-center justify-center text-[10px] text-[#C9A66B] font-bold">{a.numberInSurah}</div>
                           <p className="flex-1 text-3xl md:text-5xl text-right font-arabic leading-[4.5rem] md:leading-[6rem] text-[#111A16]">{a.text}</p>
                        </div>
                        <p className="text-[#5C6B66] text-sm md:text-lg leading-relaxed max-w-2xl">{a.englishTranslation}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 6. QIBLA VIEW */}
        {activeTab === 'qibla' && (
          <div className="max-w-xl mx-auto w-full bg-white rounded-[3rem] p-12 border border-[#EAE8E0] text-center shadow-xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-[#C9A66B]"></div>
            <h3 className="font-serif text-3xl text-[#111A16] mb-4">Qibla Finder</h3>
            <p className="text-[#7D8A86] text-sm mb-12">Point your device to align with the Kaaba.</p>
            <div className="relative w-56 h-56 mx-auto mb-12 flex items-center justify-center border-4 border-[#F4F3EE] rounded-full shadow-inner">
              {qiblaBearing ? (
                <div className="absolute w-full h-full transition-transform duration-300 ease-out" style={{ transform: `rotate(${compassRotation}deg)` }}>
                  <div className="absolute left-1/2 -translate-x-1/2 -top-6 text-4xl z-10">🕋</div>
                  <div className="absolute left-1/2 -translate-x-1/2 top-0 w-2 h-28 bg-gradient-to-t from-transparent to-[#C9A66B] rounded-full"></div>
                </div>
              ) : <button onClick={calculateQibla} className="text-[#C9A66B] font-bold hover:scale-105 transition-transform"><Crosshair size={40} className="mx-auto mb-2"/>Start Calibration</button>}
            </div>
            {qiblaBearing && !compassActive && <button onClick={activateLiveCompass} className="bg-[#C9A66B] text-white px-8 py-3 rounded-xl font-bold text-sm mb-8 animate-bounce shadow-lg">Enable Live Spin</button>}
            <button onClick={() => window.open('https://qiblafinder.withgoogle.com/')} className="w-full bg-[#111A16] text-white py-5 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-[#2A3431] transition-all"><Smartphone size={20} className="text-[#C9A66B]"/> Open Google AR Camera</button>
          </div>
        )}

        {/* 7. PREMIUM HUMAN FOOTER */}
        <footer className="mt-auto pt-20 pb-8 border-t border-[#EAE8E0]/50 text-center">
          <p className="text-[#5C6B66] text-sm font-medium mb-4">
            Crafted with <Heart size={14} className="inline text-[#C9A66B] fill-current mx-1" /> in Mangaluru by{' '}
            <a href="https://www.hmhishamahmed.com/" target="_blank" rel="noopener noreferrer" className="text-[#111A16] font-bold hover:text-[#C9A66B] transition-colors underline decoration-[#C9A66B]/30 underline-offset-4">
              HM Hisham Ahmed
            </a>
          </p>
          <div className="flex justify-center gap-8 text-[10px] font-bold uppercase tracking-[0.2em] text-[#7D8A86]">
            <button onClick={() => setShowPrivacy(true)} className="hover:text-[#111A16] transition-colors">Privacy Policy</button>
            <button onClick={() => setShowTerms(true)} className="hover:text-[#111A16] transition-colors">User Terms</button>
          </div>
          <p className="text-[10px] text-[#A4AEA9] mt-6 tracking-widest">© {new Date().getFullYear()} DEENHUB • FOR PORTFOLIO SHOWCASE</p>
        </footer>

        {/* LEGAL MODALS */}
        {(showPrivacy || showTerms) && (
          <div className="fixed inset-0 bg-[#0E1512]/90 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className="bg-white w-full max-w-lg rounded-[2.5rem] p-10 relative max-h-[85vh] overflow-y-auto shadow-2xl">
              <button onClick={() => { setShowPrivacy(false); setShowTerms(false); }} className="absolute top-8 right-8 p-2 hover:bg-[#F4F3EE] rounded-full transition-colors"><X size={20} /></button>
              <h3 className="font-serif text-3xl mb-8 text-[#111A16]">{showPrivacy ? "Privacy" : "Terms"}</h3>
              <div className="text-[#5C6B66] space-y-6 leading-relaxed">
                {showPrivacy ? (
                  <>
                    <p><strong>GPS Access:</strong> This app requests location data solely to calculate prayer timings and find local mosques. Data is processed locally and never stored.</p>
                    <p><strong>Cookies:</strong> We do not track you. No personal identification is collected.</p>
                  </>
                ) : (
                  <>
                    <p><strong>Accuracy:</strong> Timings are calculated using mathematical models. Please verify with your local Masjid for exact Jamat times.</p>
                    <p><strong>Project:</strong> DeenHub is an educational portfolio project built by Hm Hisham Ahmed.</p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}