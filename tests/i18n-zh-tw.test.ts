import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('obsidian', async () => import('./support/obsidian'));
vi.mock('../src/data/toast', () => ({ showToast: vi.fn(), hideToast: vi.fn() }));

import { TaskIndex } from '../src/data/index';
import { Projects } from '../src/data/projects';
import { Actions } from '../src/data/actions';
import { defaultCategories } from '../src/domain/category';
import { colorKey } from '../src/domain/colors';
import { lunarFull } from '../src/domain/dates';
import { habitNote, parseFrequency } from '../src/domain/habit';
import { captureNote, manualCandidate, mediaSubfolder } from '../src/domain/media-capture';
import { clipperTemplates } from '../src/domain/media-clipper';
import { mediaKey, parseMedia, statusValue as mediaStatusValue } from '../src/domain/media';
import { moodSticker } from '../src/domain/mood';
import { summaryOf } from '../src/domain/note';
import { isProjectType, isTemplatePath, noteLang, projectProperties, projectTemplate, statusOf, statusValue as projectStatusValue } from '../src/domain/project';
import { frequencyForLanguage, frequencyValue, propertyKey, propertyValue } from '../src/domain/properties';
import { parseScheduleLine, scheduleLine } from '../src/domain/schedule';
import { parseTaskLine } from '../src/domain/task';
import { newTripNote, parseTrip, tripKey } from '../src/domain/travel';
import { solarTerms } from '../src/domain/yearbook';
import {
	ACTUAL_MARK, calendarSourceName, categoryNames, compactRange, dateRange, displayCategoryName,
	folderDefaults, isZh, longDate, mediaNoteNames, monthDay, MONTHLY_SUMMARY_FALLBACKS,
	obsidianLanguage, recurringFileNames, setLang, showLunarDates, t, todayMonth,
	translations, WEEKLY_SUMMARY_FALLBACKS, words, yearMonth,
} from '../src/i18n';
import { initialSettings, migrateSettings } from '../src/settings/defaults';
import { checkedSettings } from '../src/settings/recovery';
import { vaultHarness } from './support/obsidian';

// Pure Simplified-only characters (excluding valid Traditional shared forms like 里 in 里程碑) that must never appear in zh-TW UI output.
const SIMPLIFIED_ONLY = /[与专业两个为么义乐习书买于云亚仅从会传体侧储儿关内册写农几击划则刚创删别办务动势区单占历压双发变号听启周唤围国图块坚处备复头夹实宽导层属岛带帮并库应开弃张弹强归当录态总惯愿户扫抠护择挂换据搁摄数无旧时显暂机条来构标栏样档检横欢气汇没测浏滚热状独现画盘着码确离种称竖笔筛签简类粘红约级纪纯纵纸纹线组细织终经结给络统继续维绿缀缓编缘缝缩网联节苹范荐荧获蓝补装观规视览触计订认让议记设评识词译试话该详语误说请诸读调谢败账质贴赖趋跃车轮软轴载辑输边过运还这进连适选递遗邮采钉钟钥钮铁铅铺链销锁错键长闭间阅阳际陈随隐雾静页顶项顺预频题颜飞饭鹜黄点后对电径闰腊惊蛰满]/u;

describe('Traditional Chinese (zh-TW) first-class language support', () => {
	beforeEach(() => setLang('zh-TW'));
	afterEach(() => setLang('zh'));

	it('distinguishes zh-TW / zh-HK / zh-Hant from Simplified zh / zh-CN and English', () => {
		for (const loc of ['zh-TW', 'zh-tw', 'zh_TW', 'zh-HK', 'zh-MO', 'zh-Hant', 'zh-Hant-TW']) {
			expect(obsidianLanguage(() => loc, () => 'en'), loc).toBe('zh-TW');
		}
		for (const loc of ['zh', 'zh-CN', 'zh-cn', 'zh-SG', 'zh-Hans']) {
			expect(obsidianLanguage(() => loc, () => 'en'), loc).toBe('zh');
		}
		expect(isZh('zh')).toBe(true);
		expect(isZh('zh-TW')).toBe(true);
		expect(isZh('en')).toBe(false);
		expect(showLunarDates(null)).toBe(true);
		expect(showLunarDates(false)).toBe(false);
	});

	it('translates every dictionary entry into Taiwan Traditional Chinese with zero Simplified-only leaks', () => {
		const enKeys = Object.keys(translations.en).sort();
		expect(Object.keys(translations['zh-TW']).sort()).toEqual(enKeys);
		for (const key of enKeys) {
			const tw = t(key);
			expect(tw, `Simplified char leaked in key "${key}" -> "${tw}"`).not.toMatch(SIMPLIFIED_ONLY);
		}
		// Spot-check key Taiwan idiomatic terminology
		expect(t('项目')).toBe('專案');
		expect(t('新建项目')).toBe('新建專案');
		expect(t('打开设置')).toBe('打開設定');
		expect(t('常规')).toBe('一般');
		expect(t('高级')).toBe('進階');
		expect(t('默认')).toBe('預設');
		expect(t('事件文件夹')).toBe('事件資料夾');
		expect(t('保存')).toBe('儲存');
		expect(t('撤销')).toBe('復原');
		expect(t('搜索贴纸')).toBe('搜尋貼紙');
		expect(t('书影音')).toBe('書影音');
		expect(t('水彩雾面亚克力')).toBe('水彩霧面壓克力');
		expect(t('自定义颜色')).toBe('自訂顏色');
		expect(t('本地抠图模型')).toBe('本地去背模型');
		expect(t('微软雅黑')).toBe('微軟正黑體');
		expect(t('下班去理了发，顺路买了水果')).toContain('理了髮');
		expect(t('里程碑')).toBe('里程碑');
		expect(t('小宇宙单集')).toBe('小宇宙單集');
	});

	it('formats weekdays, dates, lunar months, solar terms and calendar sources in zh-TW', () => {
		expect(Array.from({ length: 7 }, (_, i) => words.weekday(i))).toEqual(['週日', '週一', '週二', '週三', '週四', '週五', '週六']);
		expect(Array.from({ length: 7 }, (_, i) => words.weekdayCn(i))).toEqual(['週日', '週一', '週二', '週三', '週四', '週五', '週六']);
		expect(todayMonth(1, '腊月廿八')).toBe('1 月 · 農曆臘月廿八');
		expect(longDate('2026-12-05')).toBe('2026 年 12 月 5 日');
		expect(dateRange('2026-12-01', '2026-12-07')).toBe('2026 年 12 月 1 日 – 7 日');
		expect(compactRange('2026-12-01', '2026-12-07')).toBe('12月1–7日');
		expect(yearMonth('2026-12')).toBe('2026 年 12 月');
		expect(monthDay('2026-12-05')).toBe('12 月 5 日');
		expect(lunarFull('2027-01-20')).not.toMatch(SIMPLIFIED_ONLY);
		const terms = [...solarTerms(2026).values()];
		expect(terms).toEqual(expect.arrayContaining(['驚蟄', '穀雨', '小滿', '芒種', '處暑']));
		for (const term of terms) expect(term).not.toMatch(SIMPLIFIED_ONLY);
		expect(calendarSourceName('feishu')).toBe('飛書');
		expect(calendarSourceName('dingtalk')).toBe('釘釘');
		expect(calendarSourceName('custom')).toBe('日曆');
		expect(calendarSourceName('ics')).toBe('訂閱');
	});

	it('provides Traditional Chinese storage defaults, folder defaults and preset categories for new zh-TW vaults', () => {
		const s = initialSettings('zh-TW', false);
		expect(s.dailyFolder).toBe('日記');
		expect(s.weeklyFolder).toBe('復盤');
		expect(s.monthlyFolder).toBe('復盤');
		expect(s.habitFolder).toBe('習慣');
		expect(s.projectFolder).toBe('專案');
		expect(s.travelFolder).toBe('旅行');
		expect(s.mediaFolder).toBe('書影音');
		expect(s.tasksHeading).toBe('## 待辦');
		expect(s.notesHeading).toBe('## 快速筆記');
		expect(s.summaryHeading).toBe('## 今日總結');
		expect(s.focusHeading).toBe('## 本週重點');
		expect(s.weeklySummaryHeading).toBe('## 本週總結');
		expect(s.goalsHeading).toBe('## 本月目標');
		expect(s.monthlySummaryHeading).toBe('## 月度總結');
		expect(s.scheduleHeading).toBe('## 日程');
		expect(s.spanPrefix).toBe('期間/');
		expect(folderDefaults('zh-TW')).toEqual({ monthFolderFormat: 'YYYY年MM月', reviewFolder: '復盤' });
		expect(recurringFileNames['zh-TW']).toBe('重複日程.md');
		expect(ACTUAL_MARK['zh-TW']).toBe('實');
		expect(categoryNames('zh-TW')).toEqual(['工作', '生活', '個人']);
		expect(defaultCategories('zh-TW').map((c) => c.id)).toEqual(['工作', '生活', '個人']);

		// Preset category '個人' translates cleanly across all 3 display languages without changing stored id
		expect(displayCategoryName('個人')).toBe('個人');
		setLang('en');
		expect(displayCategoryName('個人')).toBe('Personal');
		setLang('zh');
		expect(displayCategoryName('個人')).toBe('个人');
		setLang('zh-TW');

		// Settings migration & recovery preserve zh-TW
		const checked = checkedSettings({ ...s, language: 'zh-TW' });
		expect(checked.damaged).toBe(false);
		const migrated = migrateSettings({ version: 13, language: 'zh-TW' }, 'en');
		expect((migrated.categories as { id: string }[]).map((c) => c.id)).toEqual(['工作', '生活', '個人']);
	});

	it('reads and writes Traditional, Simplified and English Markdown syntax seamlessly', async () => {
		// 1. Projects
		const tpl = projectTemplate('zh-TW', { tag: '工作' });
		expect(tpl).toContain('type: 專案\n狀態: 進行中\n截止:\ntags: [工作]');
		expect(tpl).toContain('## 里程碑');
		expect(isProjectType('專案')).toBe(true);
		expect(isProjectType('項目')).toBe(true);
		expect(isProjectType('项目')).toBe(true);
		expect(noteLang('專案', 'en')).toBe('zh-TW');
		expect(statusOf('暫停')).toBe('paused');
		expect(statusOf('歸檔')).toBe('done');
		expect(projectStatusValue('active', 'zh-TW')).toBe('進行中');
		expect(projectStatusValue('paused', 'zh-TW')).toBe('暫停');
		expect(projectProperties({ '開始': '2026-01-01', '截止': '2026-12-31', '狀態': '暫停' }))
			.toEqual({ start: '2026-01-01', deadline: '2026-12-31', status: 'paused' });
		expect(isTemplatePath('範本/專案範本.md')).toBe(true);

		// 2. Habits & frontmatter properties
		const hNote = habitNote({ frequency: '每周3次', start: '2026-01-01', end: '', sidebar: true }, 'zh-TW');
		expect(hNote).toContain('頻率: 每週3次\n開始: 2026-01-01\n結束: \n顯示在側欄: true');
		expect(frequencyValue('每週 4 次')).toBe('每周4次');
		expect(parseFrequency('每週4次')).toEqual({ kind: 'weekly', n: 4 });
		expect(frequencyForLanguage('每周4次', 'zh-TW')).toBe('每週4次');
		expect(propertyValue({ '習慣': ['晨讀'] }, '习惯')).toEqual(['晨讀']);
		expect(propertyKey({}, '习惯', 'zh-TW')).toBe('習慣');
		expect(propertyKey({ '习惯': [] }, '频率', 'zh-TW')).toBe('频率'); // Preserves Simplified file style

		// 3. Media capture, clipper & parsing
		expect(mediaNoteNames['zh-TW'].folders).toEqual({ book: '書', screen: '影視', music: '音樂' });
		expect(mediaSubfolder('書影音', 'book', 'zh-TW', () => false)).toBe('書影音/書');
		expect(mediaSubfolder('書影音', 'book', 'zh-TW', (p) => p === '書影音/书')).toBe('書影音/书');
		const captured = captureNote(
			{ ...manualCandidate('海邊的卡夫卡', 'book'), creators: ['村上春樹'], year: '2002', intro: '長篇小說' },
			{ status: 'doing', rating: 5, cover: '', today: '2026-12-05', lang: 'zh-TW' },
		);
		expect(captured).toContain('狀態: "在讀"');
		expect(captured).toContain('評分: 5');
		expect(captured).toContain('開始日期: 2026-12-05');
		expect(captured).toContain('## 劃線');
		const parsedMedia = parseMedia('書影音/書/海邊的卡夫卡.md', {
			type: '書', '作者': '村上春樹', '狀態': '在讀', '評分': 5, '開始日期': '2026-12-05', '短評': '好看',
		}, '書影音');
		expect(parsedMedia).toMatchObject({ kind: 'book', status: 'doing', creator: '村上春樹', rating: 5, review: '好看' });
		expect(mediaKey(parsedMedia!, 'finish', 'zh-TW')).toBe('完成日期');
		expect(mediaStatusValue('book', 'done', '在讀', 'zh-TW')).toBe('讀過');
		const clippers = clipperTemplates('');
		expect(clippers[0]!.path).toBe('書影音/書');
		expect(clippers[0]!.name).toBe('LexDays · 豆瓣讀書');
		expect(clippers[0]!.noteContentFormat).toContain('## 劃線');

		// 4. Travel, Schedules, Tasks, Summaries, Moods, Colors
		const tripMd = newTripNote({ start: '2026-05-01', end: '2026-05-02', period: '台南旅行', lang: 'zh-TW' });
		expect(tripMd).toContain('開始: 2026-05-01\n結束: 2026-05-02\n期間: 台南旅行\n地點: []');
		const parsedTrip = parseTrip('旅行/台南.md', tripMd, { '開始': '2026-05-01', '結束': '2026-05-02', '地點': ['台南'], '顏色': 'blue' });
		expect(parsedTrip).toMatchObject({ start: '2026-05-01', end: '2026-05-02', color: 'blue' });
		expect(tripKey({}, 'coords', 'zh-TW')).toBe('座標');

		const schedLine = scheduleLine({ start: '14:00', end: '15:00', title: '讀書會', actualRanges: [{ start: '14:05', end: '14:55' }] }, '2026-12-05');
		expect(schedLine).toBe('- 14:00 - 15:00 讀書會 (實 14:05-14:55)');
		expect(parseScheduleLine(schedLine)?.actualRanges).toEqual([{ start: '14:05', end: '14:55' }]);
		expect(parseScheduleLine('- 14:00 - 15:00 读书会 (实 14:05-14:55)')?.actualRanges).toEqual([{ start: '14:05', end: '14:55' }]);

		expect(parseTaskLine('- [ ] 整理會議重點 (來源: [[週會紀錄]])')?.fromMinutes).toBe(true);
		expect(summaryOf('## 五年日記\n今天天氣晴朗\n', '## 今日總結')).toBe('今天天氣晴朗');
		expect(MONTHLY_SUMMARY_FALLBACKS).toContain('月度總結');
		expect(WEEKLY_SUMMARY_FALLBACKS).toContain('本週總結');
		expect(moodSticker('開心')?.kind).toBe('happy');
		expect(moodSticker('平靜')?.kind).toBe('calm');
		expect(colorKey('黃')).toBe('yellow');
		expect(colorKey('綠')).toBe('green');
		expect(colorKey('藍')).toBe('blue');

		// 5. Vault Actions end-to-end in zh-TW
		const h = vaultHarness();
		const settings = initialSettings('zh-TW', false);
		settings.folderLayout = 'flat';
		const index = new TaskIndex(h.app, () => settings);
		const projects = new Projects(h.app, () => settings);
		const actions = new Actions(h.app, index, () => settings, projects);
		await index.build();
		const projPath = await actions.createProject('網站改版');
		expect(projPath).toBe('專案/網站改版.md');
		expect(h.contents.get(projPath!)).toContain('type: 專案\n狀態: 進行中');
		await actions.setProjectStatus(projPath!, 'paused');
		expect(h.contents.get(projPath!)).toContain('狀態: 暫停');
		await actions.createHabit({ name: '超慢跑', frequency: '每周3次', start: '2026-12-01', end: '', sidebar: true });
		expect(h.contents.get('習慣/超慢跑.md')).toContain('頻率: 每週3次');
	});
});
