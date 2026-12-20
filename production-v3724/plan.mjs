import fs from 'node:fs'
const read=f=>JSON.parse(fs.readFileSync(new URL(f,import.meta.url)))
const original=read('../production-v349/sleep24-draft.json')
const sources=['https://www.nhlbi.nih.gov/health/sleep-deprivation/body-clock','https://www.nhlbi.nih.gov/health/sleep-deprivation/health-effects','https://www.cdc.gov/niosh/motor-vehicle/driver-fatigue/','https://www.cdc.gov/sleep/about/']
const script=[
 ['٢٤ ساعة بلا نوم','لو بقيت صاحي يومًا كاملًا، وش أول شيء ممكن يتغيّر؟',1],
 ['ليش يجيك النعاس؟','كل ساعة تقضيها مستيقظًا تزيد حاجتك للنوم.',0],
 ['إشارة من الدماغ','يتراكم الأدينوسين أثناء اليقظة، وهو أحد العوامل المرتبطة بالنعاس.',0],
 ['أعدت السطر مرتين؟','بعد ليلة بلا نوم، قد يصعب عليك متابعة ما تقرأ.',1],
 ['وين حطّيت المفاتيح؟','قلّة النوم قد تصعّب تذكّر التفاصيل واتخاذ القرارات.',1],
 ['ردّك مو مثل العادة','حتى المواقف البسيطة قد يصعب فيها ضبط انفعالك.',1],
 ['تنام وأنت جالس؟','قد تغفو لثوانٍ من دون أن تنتبه. يسمّى هذا النوم الخاطف.',2],
 ['ثلاث ثوانٍ فقط','بسرعة ٦٠ كم في الساعة، تقطع السيارة ٥٠ مترًا في ثلاث ثوانٍ.',2],
 ['تخيّلها خلف المقود','قد تتأخر في ملاحظة الخطر والضغط على الفرامل.',2],
 ['إذا غلبك النعاس','لا تبدأ القيادة. وإذا كنت تقود، توقّف في مكان آمن.',2],
 ['كم تحتاج من النوم؟','من عمر ١٨ إلى ٦٠ سنة، التوصية سبع ساعات أو أكثر يوميًا.',3],
 ['موعدك الليلة','اختر وقتًا ثابتًا للنوم والاستيقاظ، حتى في نهاية الأسبوع.',3]
]
const fps=30,seconds=5,captions=[]
const shots=script.map(([heading,say,source],i)=>{
 const words=say.split(' '),start=i*seconds*1000
 words.forEach((word,j)=>captions.push({text:(j?' ':'')+word,startMs:start+Math.round(j*5000/words.length),endMs:start+Math.round((j+1)*5000/words.length),timestampMs:null,confidence:null}))
 return {...original.shots[i],heading,say,source,from:i*seconds*fps,frames:seconds*fps,groundedShoes:true}
})
const plan={...original,sources,shots,fps,duration:60,productionApproved:false,format:'silent animatic',timingStatus:'provisional'}
for(const [file,data] of Object.entries({'sleep24.json':plan,'captions.json':captions,'boards.json':{...plan,fps:1}}))fs.writeFileSync(new URL(file,import.meta.url),JSON.stringify(data,null,2),{flag:'wx'})