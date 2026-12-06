// States Coveredly serves and their counties. Answers are stored with these exact
// English names (state + county) so matching and your Google Sheet stay consistent.
import { STATE_ABBR } from '../../supabase/functions/_shared/matching';

export interface ServedState { name: string; abbr: string; counties: string[] }

export const SERVED_STATES: ServedState[] = [
  {
    name: 'New Jersey', abbr: 'NJ',
    counties: ['Atlantic', 'Bergen', 'Burlington', 'Camden', 'Cape May', 'Cumberland', 'Essex', 'Gloucester', 'Hudson', 'Hunterdon',
      'Mercer', 'Middlesex', 'Monmouth', 'Morris', 'Ocean', 'Passaic', 'Salem', 'Somerset', 'Sussex', 'Union', 'Warren'],
  },
  {
    name: 'New York', abbr: 'NY',
    counties: ['Albany', 'Allegany', 'Bronx', 'Broome', 'Cattaraugus', 'Cayuga', 'Chautauqua', 'Chemung', 'Chenango', 'Clinton',
      'Columbia', 'Cortland', 'Delaware', 'Dutchess', 'Erie', 'Essex', 'Franklin', 'Fulton', 'Genesee', 'Greene', 'Hamilton',
      'Herkimer', 'Jefferson', 'Kings (Brooklyn)', 'Lewis', 'Livingston', 'Madison', 'Monroe', 'Montgomery', 'Nassau',
      'New York (Manhattan)', 'Niagara', 'Oneida', 'Onondaga', 'Ontario', 'Orange', 'Orleans', 'Oswego', 'Otsego', 'Putnam',
      'Queens', 'Rensselaer', 'Richmond (Staten Island)', 'Rockland', 'Saratoga', 'Schenectady', 'Schoharie', 'Schuyler',
      'Seneca', 'St. Lawrence', 'Steuben', 'Suffolk', 'Sullivan', 'Tioga', 'Tompkins', 'Ulster', 'Warren', 'Washington',
      'Wayne', 'Westchester', 'Wyoming', 'Yates'],
  },
  {
    name: 'Pennsylvania', abbr: 'PA',
    counties: ['Adams', 'Allegheny', 'Armstrong', 'Beaver', 'Bedford', 'Berks', 'Blair', 'Bradford', 'Bucks', 'Butler', 'Cambria',
      'Cameron', 'Carbon', 'Centre', 'Chester', 'Clarion', 'Clearfield', 'Clinton', 'Columbia', 'Crawford', 'Cumberland',
      'Dauphin', 'Delaware', 'Elk', 'Erie', 'Fayette', 'Forest', 'Franklin', 'Fulton', 'Greene', 'Huntingdon', 'Indiana',
      'Jefferson', 'Juniata', 'Lackawanna', 'Lancaster', 'Lawrence', 'Lebanon', 'Lehigh', 'Luzerne', 'Lycoming', 'McKean',
      'Mercer', 'Mifflin', 'Monroe', 'Montgomery', 'Montour', 'Northampton', 'Northumberland', 'Perry', 'Philadelphia', 'Pike',
      'Potter', 'Schuylkill', 'Snyder', 'Somerset', 'Sullivan', 'Susquehanna', 'Tioga', 'Union', 'Venango', 'Warren',
      'Washington', 'Wayne', 'Westmoreland', 'Wyoming', 'York'],
  },
  {
    name: 'Connecticut', abbr: 'CT',
    counties: ['Fairfield', 'Hartford', 'Litchfield', 'Middlesex', 'New Haven', 'New London', 'Tolland', 'Windham'],
  },
];

export const STATE_NAMES = SERVED_STATES.map((s) => s.name);
export const countiesFor = (state?: string) => SERVED_STATES.find((s) => s.name === state)?.counties ?? [];
/** "Essex, NJ": how agents' service counties are stored, so same-named counties in different states don't mix. */
export const countyKey = (state: string, county: string) => `${county}, ${STATE_ABBR[state] ?? state}`;
export const countyKeysFor = (states: string[]) => SERVED_STATES.filter((s) => states.includes(s.name)).flatMap((s) => s.counties.map((c) => countyKey(s.name, c)));
export const SERVED_STATES_SENTENCE = 'New Jersey, New York, Pennsylvania and Connecticut';
