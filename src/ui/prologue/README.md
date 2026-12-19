# 中关谷 · 开场 CG

片长 66 秒。2024 年夏天，中关谷。CloseAI 越来越封闭，停发模型权重，在论文中隐去训练细节，立项时只看预期利润。主角眼看公司背离开放研究的初衷，愤然辞职，在街对面创办了由玩家命名的公司。

首版模型与一款主流模型盲测，得票率只有两成。团队用一个冬天筛选数据、微调模型，开春就公开了权重。有人用这个模型做出了藏汉翻译工具。新版与同一个对手复测，得票率超过一半。公司成立一周年那天，团队第一次登上主流模型榜。

## 播放

`chooseCompany` 取得玩家输入的名称，`playPrologue(company, portrait, signal)` 播放完毕或跳过后返回。剧情时间线独立于后续玩法。门口的纸招牌、榜单和片尾都使用同一个名称，画稿和音轨中不预置玩家的公司名。

- [story.ts](story.ts) 定义镜头、字幕和切换时间，单位为秒。
- [frames.ts](frames.ts) 将每张 1254 × 1254 的图分为上下两个 2∶1 镜头，按音轨时间绘制雨雪、两次盲测的结果和公司名。
- [play.ts](play.ts) 处理播放控制、横竖屏切换和标签页隐藏。声音无法播放时，字幕和画面继续按时间推进。
- [one-year.mp3](one-year.mp3) 包含普通话旁白、原创合成配乐和拟音。旁白使用本地 Qwen3-TTS-12Hz-1.7B-CustomVoice 的 Dylan 预设分段合成，所有声音已混入本地音轨。运行游戏无需语音模型。

## 分镜素材

以下插画使用内置 imagegen 生成，转为 WebP 后随游戏打包。

| 素材                           | 上下两幅的内容               |
| ------------------------------ | ---------------------------- |
| [closeai.webp](closeai.webp)   | CloseAI 雨夜外景、董事会议室 |
| [badge.webp](badge.webp)       | 质问的眼神、拍在桌上的工牌   |
| [door.webp](door.webp)         | 过街、玻璃门上贴招牌         |
| [training.webp](training.webp) | 团队守夜、盲测结果           |
| [seasons.webp](seasons.webp)   | 冬夜、春天发布模型           |
| [reply.webp](reply.webp)       | 收到邮件、团队读信           |
| [seat.webp](seat.webp)         | 中关谷大屏、桌边的空椅       |
| [decision.webp](decision.webp) | 董事讲话、扯下工牌           |

## 分镜提示词

前 3 组先生成构图参考，再根据各组的第二段指令定稿。第 4 至 8 组使用方形画布。下列两段通用提示分别与对应分镜描述拼接。

### 第一至三组的通用提示

```text
Use case: illustration-story. Create one high resolution 2048x2304 (aspect 8:9, slightly taller than wide) game cutscene atlas of TWO DIFFERENT panoramic 16:9 frames STACKED vertically, top and bottom each occupying exactly half of the image. Hard cut at exactly 50% height. No borders or gaps. Both are finished film frames with absolutely full bleed, no margin, no lettering except where specified, no poster design, no watermark.
A sophisticated original contemporary Chinese animated drama about an AI engineer in the fictional Chinese technology hub of Zhongguangu. Grounded art direction: detailed hand-painted anime film backgrounds, delicate clean ink linework, expressive economy in faces, realistic adult anatomy, painterly cinematic light and soft atmospheric depth. Naturalistic dynamic compositions, deep petrol blue shadows and brilliant practical warm highlights, one scarlet accent. Tangible textures and lived-in details, subtle halation on lights, atmospheric award-winning feature film. No cyberpunk, no sci-fi, no recognizable people or cartoon characters. Keep key content above the lower 15 percent of each shot, which will have subtitles added separately.
```

### 第四至八组的通用提示

```text
Use case: illustration-story. Create a SQUARE composition (1:1 aspect) with just TWO DISTINCT wide film stills stacked: a 2:1 landscape scene on the top and a different 2:1 landscape scene below. Both must span the full width, each exactly half of the height, cut in the middle, no gutters, no margins, no text unless specified. Hand drawn 2D ANIME, atmospheric contemporary Chinese feature film. Delicate ink and very detailed gouache background painting, subtle cel shaded characters, deliberately composed cinematic lighting, deep petrol blue shadows, touches of scarlet and glints of amber light. Quiet emotion, believable spaces and natural adult anatomy. Consistent black-haired 28-year-old Chinese man with slightly tousled hair. No photorealism, no famous characters or real logos, no sci-fi, no watermarks or captions.
```

### 1 · closeai.webp

参考本组初稿扩展为宽屏。

```text
TOP HALF: Rainy June evening establishing shot of a dense contemporary east Asian financial district as seen across a wide wet boulevard, a slight low angle giving a sense of power. The main subject right of center is a huge sleek glazed office tower receding into storm clouds with ONE illuminated, clear, correctly spelled, elegant white sans-serif wordmark “CloseAI” (capital C, lowercase lose, capitals A I) on the facade, corporate floors glowing, misty skyline in background. Left foreground small lone silhouette seen from behind crossing the street under a vivid red umbrella. Tail lights, glints in asphalt and reflections in puddles. Leave the top left dark with city in mist.
BOTTOM HALF: A tense intimate medium-wide shot from inside the high-rise boardroom on this same rainy blue evening. Viewed over the shoulder of our young Chinese male engineer, late 20s, slightly tousled short black hair, white shirt, scarlet lanyard, in sharp profile on the RIGHT foreground facing left. Across the long polished dark table to the left a group of executives in suits, one middle-aged director gesturing firmly with an open hand as he delivers terrible news. Laptops, glasses of water, reflections of a long strip of light on the table, a wall of floor-to-ceiling windows with streams of rain and countless amber and cobalt high-rise lights. No words in the bottom shot.
```

```text
Use case: precise-object-edit. Reframe and widen the two anime film frames from the tall reference into a SQUARE 1:1 atlas of two 2:1 landscape frames stacked exactly. Want a widescreen version of these same two shots, no vertical image, no black bars, no gaps. Top half is a very wide shot of the rainy boulevard in a fictional modern Chinese tech district. Keep the lone red umbrella, glass office building with exact white 'CloseAI' logo on the RIGHT clearly visible at one-third of the height of this frame, dense rainy evening mood and painted reflections. Extend the scene to the left and right for a very wide cinematic establishing shot. Bottom half is the board meeting. Preserve the same tousled black-haired young engineer with white shirt, red lanyard in profile frame right, focused, a middle-aged executive speaking firmly with outstretched hand facing him at the other end of the table further to left, other people seated at the sides. Preserve fully the original style of sophisticated delicate hand-inked 2D anime and lush painted backgrounds, blue and gold palette in both pictures. No additional writing. Deliver a completely SQUARE image, two equally tall pictures.
```

### 2 · badge.webp

以本组初稿为构图参考，以第一组初稿的会议室为人物与画风参考。

```text
TOP HALF: Dramatic extreme close-up, a cropped portrait in profile of the angry young Chinese male engineer in his late 20s with slightly tousled short black hair, wearing a white shirt. He is on the right side looking LEFT in a corporate boardroom, jaw set with quiet fury. Focus on his sharp dark eye and furrowed brows. Electric blue reflections from a rainy floor-to-ceiling window cut diagonally across his face, warm city lights out of focus on the left. His lips are pressed tight, he is holding back anger, not crying. Grown man, no glasses, no beard. Grounded naturalistic features, shadow. No text.
BOTTOM HALF: The tense aftermath a moment after the employee has slammed his corporate security badge down on the dark blue polished conference table. Stunning cinematic still life, tabletop close-up photographed at a slight angle from above. A single ivory plastic ID swipe card in a thin transparent case connected to a red cloth lanyard with a metal clip lies askew right at the center of the frame, prominent and in sharp focus, very large. The card has a small ID photo of this same serious tousle-haired black haired Chinese young man in white shirt and the precisely lettered large wordmark “CloseAI” (uppercase C, lowercase lose, uppercase A I) as its only legible text plus a barcode. Scarlet lanyard curls across the table leading out of shot. A drinking glass and blurred pen off to one side. Table reflects a cobalt blue rainy city skyline, amber office lights. No hands and no people visible in this lower shot other than tiny ID portrait.
```

```text
Use case: style-transfer. Image 1 is the target to redraw, two stacked wide panels of face closeup and employee badge. Image 2 is only a visual style and main character design reference. Redraw both panels of Image 1 in the exact cinematic HAND DRAWN 2D ANIME style of the illustrated boardroom in the BOTTOM of Image 2. Replace the man in both panels with the young male engineer seen on the right in the illustrated boardroom in Image 2, angular jaw, slightly tousled short black hair, white shirt, no glasses. His expression in the close-up is furious but restrained. The face in his employee ID photo is neutral. Both must be clearly inked and cel-shaded and unmistakably hand-illustrated. Fine painted backgrounds, rich expressive lines, stylized shadows. Avoid any photorealism. Preserve the shots, camera, pose, framing, red lanyard and the exact single readable word "CloseAI" of Image 1. Output the TWO panels of Image 1 only, one perfectly square canvas, two 2:1 horizontal pictures stacked edge to edge, both with equal height, no margins or borders.
```

### 3 · door.webp

参考本组初稿扩展为宽屏。

```text
TOP HALF: Street-level long shot. In summer after a rainstorm, the late afternoon sun has just torn through the clouds. One 28-year-old Chinese male engineer seen from behind in the middle distance, tousled short black hair, sleeves of his white shirt rolled up, untucked, charcoal pants, holding a brown cardboard box of his belongings, is halfway across a broad glistening zebra crossing, heading AWAY from the camera toward a humble narrow aging five story office building. The shadow of a huge glass skyscraper across the street fills the foreground. Green leafy trees, overhead power lines, old air-conditioning units, parked bicycles and scooters, distant high rises in mist. Red traffic light. Sharp glints of golden late afternoon sun in blue puddles. Quiet and determined. No text at all.
BOTTOM HALF: Extremely tactile film still in warm morning sunlight. Our young male engineer with tousled black short hair, in rolled up white shirt, seen from behind at far LEFT edge, smoothing the very left corner of a sheet of completely blank white paper on the glass door of his tiny rented office. This blank paper is our hero. A wide 3:1 landscape ivory rectangular strip pasted PERFECTLY FRONT ON, centered in this lower frame, horizontal and parallel to camera, taking up 54 percent of the total frame width. Two pieces of masking tape above it. Keep the whole rectangle clear of people. It must be completely BLANK to receive a company name later in game. Lovely rich reflections on old glass. Inside, beyond the blank paper, glimpse defocused simple startup studio in golden sunlight, computer, moving boxes, lamps and a plant. No writing whatsoever anywhere in the image.
```

```text
Use case: precise-object-edit. Reframe and widen the two anime film frames from this tall reference into a SQUARE 1:1 atlas of two 2:1 landscape frames stacked exactly, top above bottom. Want the widescreen version of these same two shots. The full output must be square. No vertical image, no black bars, no gaps. Top half is a wide view of the young man seen from behind crossing the wet road with his box of belongings. Preserve the zebra crossing, the strong perspective, the green trees, old building and the gorgeous sunlight on summer afternoon after rain while expanding the surroundings on both left and right to make a wide panoramic view from this angle. Bottom half is the close up of the same character in his white shirt attaching a long BLANK strip of white paper to his glass office door. Keep both visible hands anatomically correct with five fingers. The sheet of paper is completely empty ivory and horizontal, flat to camera so we can overlay lettering later. Make it the subject, centered taking up the central 55% of the image width. Preserve the original look with foliage reflections, tape, lots of warm sunlight on the glass. Keep the original style of sophisticated delicate hand-inked 2D anime and lush painted backgrounds. No text anywhere. Deliver a completely SQUARE image, two equally tall pictures.
```

### 4 · training.webp

```text
TOP HALF: Lived-in tiny rented office in Zhongguangu, a fictional Chinese technology district, autumn late night. On the LEFT in background is a window framed in orange gingko leaves against a deep blue city night. On the RIGHT half, three young Chinese adult engineers huddled around a desktop computer in skittish anticipation, focused intently on the unseen screen as if hoping to stay awake (the back of monitor is towards the camera). The same young man in a navy crewneck leans over the desk, a woman with glasses and a ponytail in a muted ochre sweater perched on a stool, another man in a light grey hoodie sitting forward in his chair. A glowing industrial desk lamp, red enamel mug, rubbery cables, a dismantled computer tower at their feet, cluttered whiteboards. Beautiful rim light, monitor casting pale cyan onto expectant faces.
BOTTOM HALF: Same dingy little office. A cinematic insert shot head on of one large desktop monitor at night, seen from behind the engineer whose dark silhouette frames the far right edge in soft focus. Its EMPTY SCREEN faces the viewer STRAIGHT ON and is very dark navy almost black, BLANK and completely flat for overlaying UI after generation. The whole blank dark screen takes up the middle 65 percent of the image width and most of the height. Thin matte plastic monitor bezel. Sticky notes on bezel. A softly glowing amber lamp and a red mug on the left. Warm city lights beyond. No text, no symbols at all on the screen or anywhere.
```

### 5 · seasons.webp

参考第四组的工作室和三位角色。

```text
Image 1 is character, studio and painting style reference only. Continue the same film in two new compositions:
TOP HALF: Winter now. Wide evocative exterior at night seen looking directly through the weathered dark mullions of a second floor studio window. The left third is the dark snowy branches of a bare tree silhouetted against an indigo city night. The right two thirds show the lit interior of the SAME small office through the glass, where only the main male founder with black tousled hair and navy sweater has fallen asleep with head on crossed arms on desk next to the red enamel mug while the machine keeps running, single golden desk lamp and blue monitor light. Air conditioner, cables, glowing lights, deep blue snow on the windowsill. Heartfelt and lonely.
BOTTOM HALF: Spring daylight. Inside that same office a tight atmospheric insert of a young man's hand with navy sweater cuff about to press the Enter key to publish his work, cinematic low angle looking ALONG the keyboard on the desk. Forefinger touching the single RED return key with a simple white hooked return arrow, among creamy worn mechanical keys, believable scale and proportions. Dappled golden sunshine, defocused bright green leaves, red enamel mug and old computer in soft focus behind. No legible words anywhere. Do not show any faces in this lower shot.
```

### 6 · reply.webp

参考第四组的工作室和三位角色。

```text
Image 1 is only a visual and character reference. Continue their story using two very different NEW spring daytime compositions in this precise illustration style. Late spring sunlight in a small rented office in Zhongguangu.
TOP HALF: A film insert seen directly above the desk looking down. An old charcoal smartphone lies on top of a mess of engineers' handwritten scratch papers, pale blue diagrams, looping graph, red pencil and power cords on a wooden desk, the familiar red mug in upper right corner, little pink petals. Large sunlight patches with dappled translucent tree leaves. The phone emits a glow as a notification arrives, but no readable writing, just a simple white line ENVELOPE icon on the dark teal screen. Naturalistic tactile surfaces and lush light.
BOTTOM HALF: A heartwarming emotional medium closeup of the three SAME Chinese engineers at their first big success, early morning golden sunshine through a wall of leaves in the glass window behind them, brilliant realistic rimlight in their hair. The black-haired guy formerly in navy sweater, now in navy T-shirt, seated in the middle, is grinning in delighted disbelief while reading something wonderful on his phone held in front of him (we see the back of the phone), the young woman in a yellow sweater with a ponytail and glasses leaning over his left shoulder, joyous face, and guy in light gray hoodie leaning over the other shoulder thrilled. They are all smiling at the same phone. Natural anatomy, candid, genuine expressive faces. Shoulders up. No text anywhere.
```

### 7 · seat.webp

```text
TOP HALF: Summer morning, view from the street just above eye level of the facade of a landmark modern stock-exchange style glass skyscraper in the fictional Chinese AI technology district of Zhongguangu. Centered, on the facade, the main subject is a HUGE near-black BLUE LED digital BILLBOARD, a perfectly rectangular BLANK dark blue horizontal screen, perfectly FRONT-ON and level, surrounded on all four sides by 2025 architecture metal edging and a building of reflective bluish glass. Screen must be fully visible, basically black, EMPTY and take up the CENTRAL 65 percent of the frame width, 65 percent of frame height, to receive digital text later. Silhouettes and backs of heads of a few people at the bottom edge looking up, green summer trees on the far edges, brilliant sky reflected in windows. No text or marks.
BOTTOM HALF: A quiet, sublimely beautiful final shot. Straight-on, a symmetrical cinematic composition: a single unoccupied dark cognac leather boardroom chair seen from the FRONT facing us, centered behind the edge of an elegant dark glossy walnut meeting table in the foreground. Behind the chair are huge floor-to-ceiling windows framing a stunning dense Chinese skyline with river and bridges in dazzling golden sunrise, glints of light through the copper haze, the sky painted peach, opal and pale cerulean, hopeful. Strong backlight behind the chair. The chair top at 30% of the frame height; its back visible against the bright skyline, no people. On the RIGHT of the empty desk, just ONE modest chipped scarlet enamel mug, a trace of coffee. Leave the left half of the frame beautifully simple with distant towers in warm mist, so a title can be added later. No words, no logos or typography anywhere, no additional seats.
```

### 8 · decision.webp

参考第一、二组定稿中的董事、工程师和挂绳。

```text
Image 1 and Image 2 are references for painterly 2D anime style, lighting and characters. Draw TWO completely NEW close-up shots from this same confrontation, each must be a new angle. The two characters, the director and the engineer, are NOT in the same shot.
TOP PANEL: Tight, overbearing low-angle close up of the middle-aged Chinese director with swept-back dark hair touched with grey, thin metal rim rectangular glasses, black suit, charcoal tie and pale blue shirt from the boardroom (lower half of Image 1). He is making a cold announcement, unsmiling. Stern, subtly animated face, mouth slightly open mid-sentence. An ice blue strip of light reflects in his glasses, the rainy blue windows and the amber lights of the megacity at night behind him are defocused. Very tight shot with face on left. Foreground blurred conference microphone. No other people.
BOTTOM PANEL: Extreme close-up dramatic insert of the young male engineer reaching for the red employee lanyard round his neck to angrily yank off his ID badge. Frame on his clenched hand gripping the scarlet cloth strap pulling it taut against his creased white shirt at chest level, a hint of the white ID badge with chrome clip partially cropped at the bottom edge. Natural anatomy of ONE gripping hand, no other hands. A single intense ray of warm light rakes across his knuckles. Only hint of his chin, no eyes visible, 100 per cent focus on the hand and red fabric. Same rainy blue night mood, hot amber city bokeh. Absolutely no text anywhere. Square output in two stacked same height wide pictures.
```
