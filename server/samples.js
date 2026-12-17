// Each starter question has a companion prompt testing the same concept.
function pair(concept, first, second) {
  return [first, second].map(([prompt, correct, ...rest]) => ({
    concept,
    prompt,
    options: [correct, ...rest.slice(0, 3)],
    answer: 0,
    explanation: rest[3],
  }))
}

export const samples = {
  javascript: {
    title: 'JavaScript basics',
    pairs: [
      pair(
        'Arrays',
        [
          'Which expression reads the first item of an array called items?',
          'items[0]',
          'items[1]',
          'items.first()',
          'items[-1]',
          'JavaScript array positions start at zero.',
        ],
        [
          'What does ["a", "b", "c"][1] return?',
          '"b"',
          '"a"',
          '"c"',
          'undefined',
          'Index 1 selects the second item because the first index is 0.',
        ]
      ),
      pair(
        'Variable declarations',
        [
          'Which keyword declares a block-scoped variable you can reassign?',
          'let',
          'const',
          'var',
          'static',
          'let is block-scoped and allows reassignment. var is function-scoped.',
        ],
        [
          'Which declaration prevents assigning a new value to the name score?',
          'const score = 5',
          'let score = 5',
          'var score = 5',
          'score = 5',
          'A const binding cannot be reassigned.',
        ]
      ),
      pair(
        'Equality',
        [
          'Which operator compares both type and value without coercion?',
          '===',
          '==',
          '=',
          '!=',
          'Strict equality (===) compares without converting types.',
        ],
        [
          'What does 5 === "5" evaluate to?',
          'false',
          'true',
          '5',
          'undefined',
          'A number and a string have different types, so strict equality returns false.',
        ]
      ),
      pair(
        'Array methods',
        [
          'Which method adds an item to the end of an array in place?',
          'push()',
          'pop()',
          'shift()',
          'map()',
          'push appends new items. pop removes the last item.',
        ],
        [
          'What is the result of [4, 8].push(12)?',
          '3',
          '12',
          '[4, 8, 12]',
          'undefined',
          'push changes the array and returns its new length, three.',
        ]
      ),
      pair(
        'Types',
        [
          'What does typeof true return?',
          '"boolean"',
          '"true"',
          '"number"',
          '"string"',
          'true and false belong to the boolean type.',
        ],
        [
          'Which of these values has type boolean?',
          '3 > 2',
          '"false"',
          '0',
          'null',
          'Comparisons return true or false. Quotation marks turn false into text.',
        ]
      ),
    ],
  },
  space: {
    title: 'Solar system',
    pairs: [
      pair(
        'Planet order',
        [
          'Which planet is closest to the Sun?',
          'Mercury',
          'Earth',
          'Mars',
          'Venus',
          'Mercury has the smallest orbit of the eight planets.',
        ],
        [
          'Which planet orbits the Sun inside the orbit of Venus?',
          'Mercury',
          'Jupiter',
          'Earth',
          'Mars',
          'Mercury comes first, followed by Venus and Earth.',
        ]
      ),
      pair(
        'Gas giants',
        [
          'Which planet is the largest in the solar system?',
          'Jupiter',
          'Saturn',
          'Neptune',
          'Mars',
          'Jupiter is a gas giant about 11 Earth diameters wide.',
        ],
        [
          'The Great Red Spot is a storm on which gas giant?',
          'Jupiter',
          'Saturn',
          'Mars',
          'Venus',
          'Jupiter is home to the Great Red Spot, a huge persistent storm.',
        ]
      ),
      pair(
        'Moons',
        [
          'Which planet has the moons Phobos and Deimos?',
          'Mars',
          'Earth',
          'Mercury',
          'Venus',
          'Mars has two small moons named Phobos and Deimos.',
        ],
        [
          'How many natural moons does Mars have?',
          'Two',
          'None',
          'One',
          'Four',
          'Phobos and Deimos are the two moons of Mars.',
        ]
      ),
      pair(
        'The Sun',
        [
          'What kind of object is the Sun?',
          'A star',
          'A comet',
          'A planet',
          'An asteroid',
          'The Sun is a star powered by nuclear fusion.',
        ],
        [
          'What powers the Sun at its core?',
          'Nuclear fusion',
          'Burning coal',
          'Electric currents',
          'Nuclear fission',
          'In the core, hydrogen nuclei fuse into helium and release energy.',
        ]
      ),
      pair(
        'Orbits',
        [
          'How long does Earth take to orbit the Sun once?',
          'About 365 days',
          '24 hours',
          '28 days',
          '12 hours',
          'One orbit defines a year, about 365.25 days.',
        ],
        [
          'Which motion gives Earth its year?',
          'Revolution around the Sun',
          'Rotation on its axis',
          'The orbit of the Moon',
          'The solar cycle',
          'Earth revolves around the Sun in one year and rotates in about a day.',
        ]
      ),
    ],
  },
  geography: {
    title: 'World geography',
    pairs: [
      pair(
        'Continents',
        [
          'Which continent is largest by land area?',
          'Asia',
          'Africa',
          'Antarctica',
          'South America',
          'Asia covers about 30% of Earth’s land area.',
        ],
        [
          'Which continent contains both India and Japan?',
          'Asia',
          'Africa',
          'Europe',
          'Australia',
          'India is in South Asia and Japan is in East Asia.',
        ]
      ),
      pair(
        'Oceans',
        [
          'Which ocean covers the largest area?',
          'Pacific',
          'Atlantic',
          'Indian',
          'Arctic',
          'The Pacific spans more area than any other ocean.',
        ],
        [
          'Which ocean separates Japan from California?',
          'Pacific',
          'Atlantic',
          'Indian',
          'Southern',
          'Japan and California lie on opposite sides of the Pacific.',
        ]
      ),
      pair(
        'Capitals',
        [
          'What is the capital of Australia?',
          'Canberra',
          'Sydney',
          'Melbourne',
          'Perth',
          'Canberra was chosen as the national capital between Sydney and Melbourne.',
        ],
        [
          'Canberra is the capital of which country?',
          'Australia',
          'Canada',
          'Austria',
          'New Zealand',
          'Canberra is in the Australian Capital Territory.',
        ]
      ),
      pair(
        'Rivers',
        [
          'Which river runs through Cairo?',
          'Nile',
          'Amazon',
          'Danube',
          'Ganges',
          'The Nile flows north through Egypt and passes through Cairo.',
        ],
        [
          'Which sea does the Nile flow into?',
          'Mediterranean Sea',
          'Red Sea',
          'Black Sea',
          'Arabian Sea',
          'The Nile forms a delta on the Mediterranean coast of Egypt.',
        ]
      ),
      pair(
        'Latitude',
        [
          'Which line marks zero degrees of latitude?',
          'Equator',
          'Prime Meridian',
          'Tropic of Cancer',
          'Arctic Circle',
          'Latitude measures distance north or south of the Equator in degrees.',
        ],
        [
          'What separates the Northern and Southern Hemispheres?',
          'Equator',
          'Prime Meridian',
          'International Date Line',
          'Antarctic Circle',
          'The Equator circles Earth at zero degrees latitude.',
        ]
      ),
    ],
  },
}
