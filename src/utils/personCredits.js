import $L from '../services/i18n.js';

import {SHOWS_EVERYTHING} from './detailSectionLayout';
import {localeDate} from './dateFormat';
import {parseServerDate} from './serverDate';

// A birthday is a calendar date, not a moment. Both servers send it anchored to
// UTC, so reading it back in the viewer's zone moves it a day earlier for
// anyone west of it. The parts are taken as written and rebuilt locally.
const personCalendarDate = (value) => {
	const parsed = parseServerDate(value);
	return parsed ? new Date(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()) : null;
};

const sortByOption = (list, sortOption, titleOf, dateOf) => {
	const sorted = (Array.isArray(list) ? list : []).slice();
	const byTitle = (a, b) => titleOf(a).toLowerCase().localeCompare(titleOf(b).toLowerCase());

	if (sortOption === 'alphabetical') {
		sorted.sort(byTitle);
		return sorted;
	}

	// A title with no date on file sorts to the end either way, so the row never
	// opens on something that can't be placed.
	const direction = sortOption === 'releaseDateAsc' ? 1 : -1;
	sorted.sort((a, b) => {
		const dateA = dateOf(a);
		const dateB = dateOf(b);
		if (!dateA && !dateB) return byTitle(a, b);
		if (!dateA) return 1;
		if (!dateB) return -1;
		return direction * ((dateA - dateB) || byTitle(a, b));
	});
	return sorted;
};

// Formatted in UTC, since an old engine and its formatter can disagree on daylight saving for a date
// decades back, which moves local midnight to the day before.
const formatPersonDate = (value) => {
	const date = parseServerDate(value);
	return date && localeDate(date, {year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'});
};

const personAge = (birthValue, deathValue) => {
	const birth = personCalendarDate(birthValue);
	if (!birth) return null;
	const end = personCalendarDate(deathValue) || new Date();
	let age = end.getFullYear() - birth.getFullYear();
	const monthDiff = end.getMonth() - birth.getMonth();
	if (monthDiff < 0 || (monthDiff === 0 && end.getDate() < birth.getDate())) age -= 1;
	return age > 0 ? age : null;
};

// Born, then either the date they died or how old they are now. Someone with
// neither date on file gets no lines at all rather than an empty row.
export const personDateLines = (birthValue, deathValue) => {
	const lines = [];
	const born = formatPersonDate(birthValue);
	if (born) lines.push($L('Born {date}').replace('{date}', born));

	const died = formatPersonDate(deathValue);
	if (died) {
		lines.push($L('Died {date}').replace('{date}', died));
	} else if (born) {
		const age = personAge(birthValue);
		if (age) lines.push($L('Age {age}').replace('{age}', age));
	}

	return lines;
};

const itemDate = (item) => parseServerDate(item.PremiereDate) || (item.ProductionYear ? new Date(item.ProductionYear, 0, 1) : null);

export const sortFilmography = (items, sortOption = 'alphabetical') => sortByOption(items, sortOption, (item) => item.Name || '', itemDate);

// The filmography comes back as one list, and each kind of work gets its own
// row. An episode of a series the person is billed on is already covered by
// that series, so only the rest count as a guest appearance. Guest appearances
// and music videos each have a switch in the detail sections setting, and a
// hidden one comes back empty.
export const splitFilmography = (items, showsSection = SHOWS_EVERYTHING, sortOption = 'alphabetical') => {
	const all = sortFilmography(Array.isArray(items) ? items : [], sortOption);
	const movies = all.filter((item) => item.Type === 'Movie');
	const series = all.filter((item) => item.Type === 'Series');
	const videos = all.filter((item) => item.Type === 'MusicVideo');
	const seriesIds = new Set(series.map((item) => item.Id));
	const guests = all.filter((item) => item.Type === 'Episode' && (!item.SeriesId || !seriesIds.has(item.SeriesId)));
	const showsGuests = showsSection('guestAppearances');
	const showsVideos = showsSection('musicVideos');
	// Everything the person is in, for a page with no other row. It can't bring back a hidden kind.
	const hidden = new Set((showsGuests ? [] : guests).concat(showsVideos ? [] : videos).map((item) => item.Id));
	const appearances = all.filter((item) => !hidden.has(item.Id));

	return {movies, series, guestAppearances: showsGuests ? guests : [], musicVideos: showsVideos ? videos : [], appearances};
};

// What the person did on a title, as one line for its card: the character an actor played, or the
// job for anyone in the crew. Several roles arrive one per line, and somebody both in front of and
// behind the camera gets both.
const CREW_LABELS = {
	Director: () => $L('Director'),
	Writer: () => $L('Writer'),
	Producer: () => $L('Producer'),
	Composer: () => $L('Composer'),
	Conductor: () => $L('Conductor'),
	Lyricist: () => $L('Lyricist'),
	Arranger: () => $L('Arranger'),
	Engineer: () => $L('Engineer'),
	Mixer: () => $L('Mixer'),
	Remixer: () => $L('Remixer'),
	Creator: () => $L('Creator'),
	Editor: () => $L('Editor'),
	Artist: () => $L('Artist'),
	Illustrator: () => $L('Illustrator')
};

const ACTING_TYPES = ['Actor', 'GuestStar'];

const splitRoles = (role) => String(role || '').split('\n').map((line) => line.trim()).filter(Boolean);

export const personRoleLabel = (credits) => {
	const parts = [];
	const add = (text) => {
		if (text && parts.indexOf(text) < 0) parts.push(text);
	};
	(credits || []).forEach((credit) => {
		const roles = splitRoles(credit.Role);
		if (ACTING_TYPES.indexOf(credit.Type) >= 0 || (!credit.Type && roles.length)) {
			if (roles.length) add($L('as {character}').replace('{character}', roles.join(', ')));
			return;
		}
		// A crew credit's role is often the job again, or a finer one like "Screenplay".
		const job = roles.length ? roles.join(', ') : (CREW_LABELS[credit.Type] ? CREW_LABELS[credit.Type]() : credit.Type);
		add(job);
	});
	return parts.join(' \u00b7 ');
};

// The role rides along on the card as its own line, and the rest of the cast is let go.
export const withPersonRoles = (items, personId) => items.map(({People, ...item}) => {
	const role = personRoleLabel((People || []).filter((person) => person.Id === personId));
	return role ? {...item, Subtitle: role, _personRole: role} : item;
});

const creditTitle = (credit) => credit.title || credit.name || credit.originalTitle || credit.originalName || '';

const creditDate = (credit) => credit.releaseDate || credit.release_date || credit.firstAirDate || credit.first_air_date || null;

export const sortCredits = (credits, sortOption = 'alphabetical') =>
	sortByOption(credits, sortOption, creditTitle, (credit) => personCalendarDate(creditDate(credit)));
