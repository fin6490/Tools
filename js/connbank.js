// connbank.js — the hand-made Connections grids, one a day from 29 December 2026.
// Each grid is four lines, easiest group first: "What links them | tile, tile, tile, tile".
// *Stars* mark the part of a tile the link is about; they show up in bold once
// the group is found ("w*eight*"). Every group is about maths or numbers: maths
// words, kinds of number, sums, and the numbers in films, music, sport and money.
// Most have a trap: tiles that look like a fifth member of another group.
// Checked by build/conn-check.mjs: 16 different tiles, hidden words really there,
// every sum right, and only one way to finish a grid of numbers.
export const GRIDS = [
`Averages and spread | Mean, Median, Mode, Range
Parts of a circle | Radius, Arc, Chord, Sector
Kinds of angle | Acute, Right, Obtuse, Reflex
Kinds of triangle | Scalene, Isosceles, Equilateral, Right-angled`,
`Multiples of 10 | 20, 40, 50, 60
Square numbers | 4, 9, 36, 100
Prime numbers | 2, 13, 17, 47
Cube numbers | 1, 8, 27, 64`,
`Five ___ | Guys, Pillars, Alive, Senses
Three ___ | Musketeers, Little pigs, Blind mice, Lions
Four ___ | Seasons, Candles, Tops, Weddings
Seven ___ | Dwarfs, Deadly sins, Samurai, Nation Army`,
`Multiples of 5 | 60, 80, 95, 130
Multiples of 7 | 35, 63, 70, 98
Square numbers | 36, 49, 64, 100
Triangular numbers | 15, 21, 66, 91`,
`Add | Plus, Sum, Total, Altogether
Take away | Minus, Difference, Less, Subtract
Multiply | Times, Product, Lots of, Double
Divide | Share, Split, Goes into, Halve`,
`Poker hands | Pair, Flush, Straight, Full house
Bingo calls | Clickety-click, Two little ducks, Unlucky for some, Doctor's orders
Kinds of line | Curved, Dotted, Parallel, Vertical
Things to do to a number | Round, Double, Halve, Square`,
`Make 12 | 3 × 4, 24 ÷ 2, 17 − 5, √144
Make 16 | 2 × 8, 20 − 4, 32 ÷ 2, 4²
Make 18 | 3 × 6, 2 × 9, 36 ÷ 2, 25 − 7
Make 20 | 4 × 5, 40 ÷ 2, √400, 5² − 5`,
`Units of time | Second, Minute, Hour, Day
Units of length | Inch, Foot, Yard, Mile
Units of weight | Ounce, Pound, Stone, Ton
Units of money | Penny, Dollar, Euro, Yen`,
`Multiples of 9 | 9, 27, 54, 108
Factors of 24 | 3, 6, 12, 24
Prime numbers | 11, 19, 43, 97
Powers of 2 | 1, 2, 8, 64`,
`Bands | U2, Blink-182, Maroon 5, Sum 41
Songs | 7 Rings, 500 Miles, Mambo No. 5, One Dance
Films | Apollo 13, 12 Angry Men, Ocean's Eleven, District 9
Books | Catch-22, Fahrenheit 451, Slaughterhouse 5, The 39 Steps`,
`3D shapes | Cube, Cone, Sphere, Cylinder
Shapes with straight sides | Square, Triangle, Hexagon, Pentagon
On a graph | Axis, Origin, Scale, Curve
Change a number | Double, Halve, Treble, Round up`,
`British coins, in pence | 2, 5, 20, 50
Square numbers | 16, 36, 81, 100
Multiples of 11 | 11, 22, 55, 99
Prime numbers | 17, 47, 97, 101`,
`Mean two | Pair, Couple, Duo, Brace
Mean three | Trio, Treble, Hat-trick, Trilogy
Mean one | Ace, Single, Solo, Unit
Mean nothing at all | Nil, Love, Duck, Zilch`,
`Worth a half | 50%, 0.5, 4/8, 7/14
Worth a quarter | 25%, 0.25, 3/12, 5/20
Worth a tenth | 10%, 0.1, 3/30, 5/50
Worth a fifth | 20%, 0.2, 2/10, 4/20`,
`French | Un, Deux, Trois, Quatre
Spanish | Uno, Dos, Tres, Cuatro
German | Eins, Zwei, Drei, Vier
Italian | Sette, Otto, Nove, Dieci`,
`Six legs | Ant, Beetle, Wasp, Ladybird
Eight legs | Octopus, Tick, Mite, Tarantula
Round | Coin, Wheel, Dartboard, Frisbee
Hiding pi | S*pi*der, *Pi*zza, *Pi*rate, Cham*pi*on`,
`Days in a month | 28, 29, 30, 31
Players in a sports team | 4, 6, 9, 11
Cube numbers | 1, 8, 27, 64
Square numbers | 16, 25, 36, 49`,
`Scoring in tennis | Love, Deuce, Fifteen, Advantage
Scoring in golf | Par, Birdie, Eagle, Bogey
Scoring in cricket | Duck, Century, Boundary, Single
Scoring in darts | Bullseye, Treble, Double top, Checkout`,
`Spelt with three letters | 1, 2, 6, 10
Spelt with four letters | 0, 4, 5, 9
Spelt with five letters | 3, 7, 8, 60
Multiples of 11 | 33, 44, 55, 66`,
`Months with 30 days | April, June, September, November
Months with 31 days | January, March, May, August
Leap years | 2000, 2012, 2024, 2028
Not leap years | 1900, 2022, 2027, 2100`,
`Consoles | PlayStation 5, Xbox 360, Nintendo 64, Atari 2600
Brands | 7 Up, WD-40, Levi's 501, Chanel No. 5
Cars | Fiat 500, Porsche 911, Mazda 3, Peugeot 206
Went to space | Apollo 11, Vostok 1, Voyager 2, Sputnik 1`,
`Next comes 10 | 4 6 8 …, 1 3 6 …, 13 12 11 …, 80 40 20 …
Next comes 16 | 2 4 8 …, 1 4 9 …, 10 12 14 …, 128 64 32 …
Next comes 13 | 3 5 8 …, 7 9 11 …, 10 11 12 …, 28 23 18 …
Next comes 25 | 4 9 16 …, 10 15 20 …, 100 75 50 …, 19 21 23 …`,
`Prime ___ | Number, Minister, Time, Suspect
Double ___ | Decker, Dutch, Glazing, Act
Square ___ | Root, Dance, Mile, Meal
Quarter ___ | Final, Back, Pounder, Master`,
`Multiples of 12 | 24, 36, 60, 84
Square numbers | 1, 49, 64, 81
Prime numbers | 61, 89, 97, 139
Digits add up to 10 | 19, 37, 82, 91`,
`Famous mathematicians | Newton, Euclid, Pythagoras, Fibonacci
Famous scientists | Einstein, Fleming, Hawking, Darwin
Computer pioneers | Turing, Lovelace, Babbage, Hopper
Units named after people | Watt, Joule, Ohm, Volt`,
`Triangular food | Toblerone, Samosa, Dorito, Pizza slice
Food with a hole in it | Doughnut, Bagel, Onion ring, Polo
Spherical food | Malteser, Meatball, Pea, Scotch egg
Square food | Ravioli, Waffle, After Eight, Cream cracker`,
`Multiples of 8 | 16, 48, 56, 64
Factors of 36 | 4, 9, 12, 18
Triangular numbers | 10, 21, 55, 78
Fibonacci numbers | 5, 8, 13, 34`,
`Rhyme with two | Shoe, Blue, Zoo, Glue
Rhyme with four | Door, Score, Floor, Store
Rhyme with nine | Wine, Pine, Sign, Shrine
Rhyme with six | Bricks, Tricks, Mix, Sticks`,
`Smaller than a quarter turn | 12°, 45°, 60°, 89°
Quarter, half and full turns | 90°, 180°, 270°, 360°
Obtuse angles | 91°, 100°, 135°, 179°
Reflex angles | 181°, 200°, 300°, 359°`,
`Fractions | Half, Third, Fifth, Eighth
American coins | Quarter, Dime, Nickel, Penny
Units of time | Minute, Hour, Day, Week
Where you finished | First, Last, Second, Runner-up`,
`On Countdown | Vowel, Consonant, Conundrum, Numbers round
The Big Bang Theory | Sheldon, Leonard, Howard, Raj
TV shows with a number | The 1% Club, Fifteen to One, 24, Blake's 7
Films about maths | Hidden Figures, A Beautiful Mind, Good Will Hunting, Moneyball`,
`Adele albums | 19, 21, 25, 30
Square numbers | 9, 16, 36, 81
Multiples of 6 | 60, 72, 84, 96
Prime numbers | 43, 67, 71, 79`,
`Tell the time | Sundial, Stopwatch, Hourglass, Clock
Measure a length | Ruler, Tape measure, Trundle wheel, Metre stick
Help with sums | Abacus, Calculator, Spreadsheet, Till
Measure the weather | Thermometer, Barometer, Rain gauge, Anemometer`,
`Square numbers | 1, 9, 64, 81
One more than a square | 17, 26, 65, 82
One less than a square | 8, 15, 35, 80
Double a square | 2, 50, 72, 98`,
`Metric lengths | Millimetre, Centimetre, Metre, Kilometre
Imperial lengths | Inch, Foot, Yard, Mile
Big numbers | Million, Billion, Trillion, Googol
Distances in space | Light year, Parsec, Light minute, Earth to the Sun`,
`3D shapes | Cube, Sphere, Prism, Cylinder
Measurements | Width, Length, Depth, Area
Triangular things | Toblerone, Pizza slice, Give way sign, Samosa
A number plus one letter | *Ten*t, C*one*, B*one*, H*eight*`,
`Make 42 | 6 × 7, 3 × 14, 84 ÷ 2, 50 − 8
Make 54 | 6 × 9, 3 × 18, 108 ÷ 2, 60 − 6
Make 56 | 7 × 8, 4 × 14, 112 ÷ 2, 50 + 6
Make 63 | 7 × 9, 3 × 21, 126 ÷ 2, 8² − 1`,
`Slang for money | Pony, Monkey, Grand, Quid
American coins | Dime, Nickel, Quarter, Cent
Currencies | Yen, Euro, Dollar, Rand
Old British coins | Shilling, Farthing, Florin, Guinea`,
`Multiples of 3 | 9, 27, 36, 123
Multiples of 4 | 8, 44, 92, 128
Multiples of 5 | 10, 25, 80, 95
Multiples of 7 | 14, 35, 42, 77`,
`Named after two | *Bi*cycle, *Bi*noculars, *Bi*plane, *Bi*lingual
Named after three | *Tri*dent, *Tri*pod, *Tri*athlon, *Tri*ceratops
Named after eight | *Oct*opus, *Oct*agon, *Oct*ave, *Oct*ober
Named after a hundred | *Cent*ury, *Cent*ipede, *Cent*imetre, *Cent*urion`,
`Star Wars droids | R2-D2, C-3PO, BB-8, K-2SO
Chemical formulas | H2O, CO2, O2, CH4
Vitamins | B12, B6, D3, K2
Squares on a chessboard | E4, D5, G7, H8`,
`Factors of 100 | 5, 20, 50, 100
Factors of 12 | 3, 4, 6, 12
Prime numbers | 23, 59, 83, 89
Multiples of 9 | 27, 63, 90, 99`,
`Famous years | 1066, 1666, 1912, 1969
Adele albums | 19, 21, 25, 30
Films with just a number for a name | 300, 1917, 1984, 1408
Turns, in degrees | 45, 90, 180, 360`,
`Come to 10 | 10% of 100, 50% of 20, 25% of 40, 20% of 50
Come to 12 | 10% of 120, 50% of 24, 25% of 48, 75% of 16
Come to 15 | 10% of 150, 50% of 30, 25% of 60, 75% of 20
Come to 20 | 10% of 200, 50% of 40, 25% of 80, 20% of 100`,
`Metric for big things | Kilo, Mega, Giga, Tera
Metric for small things | Milli, Micro, Nano, Centi
Go in front of -gon | Penta, Hexa, Octa, Deca
Start with how many they have | *Uni*corn, *Bi*cycle, *Tri*cycle, *Quad* bike`,
`Number puzzles | Sudoku, Kakuro, KenKen, Futoshiki
Word puzzles | Crossword, Wordle, Anagram, Wordsearch
Games with dice | Yahtzee, Craps, Monopoly, Backgammon
Board games with no dice | Chess, Go, Draughts, Othello`,
`Multiples of 6 | 24, 30, 60, 72
Powers of 2 | 2, 4, 16, 32
Powers of 3 | 1, 3, 9, 27
Prime numbers | 7, 23, 29, 79`,
`How likely? | Certain, Likely, Even chance, Impossible
Games of chance | Roulette, Lottery, Bingo, Raffle
On a Monopoly board | Jail, Go, Mayfair, Free Parking
For making things random | Coin, Dice, Spinner, Pack of cards`,
`Square numbers | 4, 16, 49, 81
Prime numbers | 37, 53, 67, 83
Digits add up to 7 | 52, 61, 124, 133
Digits multiply to 12 | 26, 34, 43, 62`,
`Ten of them | Commandments, Bowling pins, Fingers, Decathlon events
Nine of them | Cat's lives, Muses, Baseball team, Boxes in a sudoku
Four of them | Gospels, Ghostbusters, Ninja Turtles, Chess rooks
Three of them | Musketeers, Wise monkeys, Little pigs, Stooges`,
`Half ___ | Term, Time, Moon, Marathon
Full ___ | Stop, English, Monty, House
Zero ___ | Gravity, Tolerance, Hour, Sugar
Whole ___ | Number, Grain, Meal, Sale`,
`Worth 1 | 5⁰, 1⁸, √1, 9 ÷ 9
Worth 16 | 4², 2⁴, √256, 8 × 2
Worth 64 | 8², 4³, 2⁶, 32 × 2
Worth 81 | 9², 3⁴, 27 × 3, 162 ÷ 2`,
`Also in music | Scale, Chord, Bar, Triangle
On a map | Grid, Coordinates, Contour, Compass
Parts of a circle | Radius, Arc, Sector, Diameter
Kinds of chart | Pie, Line, Tally, Scatter`,
`Factors of 60 | 5, 12, 20, 30
Square numbers | 9, 36, 49, 64
Prime numbers | 11, 31, 37, 71
Triangular numbers | 6, 10, 28, 78`,
`Groups of musicians | Duet, Trio, Quartet, Quintet
Born together | Twins, Triplets, Quads, Quins
Stretches of years | Decade, Century, Millennium, Olympiad
Words for a number | Dozen, Score, Gross, Couple`,
`___ number | Prime, Phone, House, Page
___ chart | Pie, Bar, Flow, Tally
___ triangle | Bermuda, Love, Isosceles, Equilateral
___ square | Magic, Times, Set, Trafalgar`,
`Multiples of 25 | 25, 50, 75, 150
The same backwards | 11, 77, 101, 252
Square numbers | 9, 36, 49, 121
Prime numbers | 2, 5, 47, 83`,
`Three sides | Give way sign, Samosa, Set square, Bermuda Triangle
Four sides | Chessboard, Kite, Door, Football pitch
Six sides | Honeycomb cell, Hex nut, Pencil end, Dice
No corners | Full moon, Penny, Wheel, Hula hoop`,
`Make 10 | 4 + 2 × 3, 16 − 2 × 3, (2 + 3) × 2, 20 ÷ 4 × 2
Make 11 | 3 + 2 × 4, 5 + 12 ÷ 2, 2 × 5 + 1, 21 − 5 × 2
Make 14 | 2 + 3 × 4, 20 − 2 × 3, (3 + 4) × 2, 4 + 20 ÷ 2
Make 20 | 8 + 3 × 4, (2 + 3) × 4, 5 × 5 − 5, 2 + 6 × 3`,
`On playing cards | A, J, Q, K
Vowels | E, I, O, U
Roman numerals | D, L, M, V
The same upside down | H, N, S, Z`,
`First ___ | Aid, Lady, Kiss, Impression
Second ___ | Fiddle, Helping, Nature, Wind
Third ___ | Party, Degree, Umpire, Rail
Triple ___ | Jump, Crown, Threat, Word score`,
`Trebles on a dartboard | 27, 33, 42, 60
Multiples of 5 | 50, 55, 65, 95
Prime numbers | 3, 5, 59, 97
Square numbers | 16, 49, 64, 100`,
`Have a face | Clock, Cube, Cliff, Watch
Have a scale | Map, Fish, Ruler, Thermometer
Have a base | Triangle, Army, Lamp, Logarithm
Have a root | Tree, Tooth, Hair, Equation`,
`Multiples of 10 | 10, 30, 80, 110
Angles in regular shapes | 60, 90, 108, 135
Square numbers | 16, 25, 49, 100
Fibonacci numbers | 13, 21, 34, 144`,
`Bands missing their number | Blink, Maroon, Sum, Level
Answers in maths | Product, Difference, Quotient, Total
Fictional groups missing their number | Famous, Secret, Fantastic, Magnificent
Films missing their number | Apollo, District, Super, Fahrenheit`,
`Bingo calls | Legs eleven, Kelly's eye, Two fat ladies, Key of the door
Counted in nursery rhymes | Blind mice, Little ducks, Blackbirds, Currant buns
Threes in fairy tales | Bears, Little pigs, Billy goats, Wishes
Seven of them | Dwarfs, Seas, Deadly sins, World Wonders`,
`Worth three quarters | 75%, 0.75, 6/8, 9/12
Worth two fifths | 40%, 0.4, 4/10, 6/15
Worth one third | 2/6, 3/9, 5/15, 7/21
Worth two thirds | 4/6, 6/9, 8/12, 10/15`,
`Recipe measures | Teaspoon, Cup, Pinch, Knob
Science units | Volt, Watt, Decibel, Amp
Computer storage | Byte, Megabyte, Gigabyte, Terabyte
Old lengths | Furlong, Fathom, League, Cubit`,
`Multiples of 7 | 14, 35, 63, 77
Double a prime | 22, 38, 46, 142
Square numbers | 9, 25, 49, 100
Triangular numbers | 6, 10, 15, 66`,
`Less than 20 | IV, IX, XI, XIV
From 20 to 99 | XL, XC, LX, XXV
From 100 to 999 | CC, CD, DC, CM
1,000 or more | MC, MD, MM, MCM`,
`Two of them | Nostrils, Chopsticks, Twins, Earrings
Three of them | Traffic lights, Cricket stumps, Blind mice, Primary colours
Five of them | Olympic rings, Vowels, Spice Girls, Pentagon sides
Six of them | Snooker pockets, Guitar strings, Insect legs, Henry's wives`,
`Multiples of 13 | 52, 65, 104, 143
Factors of 48 | 3, 6, 12, 24
Square numbers | 9, 16, 49, 144
Fibonacci numbers | 5, 13, 21, 34`,
`Measured in degrees | Angles, Temperature, Latitude, Longitude
Measured in litres | Petrol, Milk, Paint, Bath water
Measured in metres | Long jumps, Mountains, Fabric, Swimming pools
Have their own scale | Earthquakes, Wind, Chillies, Acids`,
`Make 24 | 3 × 8, 4 × 6, 48 ÷ 2, 5² − 1
Make 36 | 4 × 9, 3 × 12, 72 ÷ 2, 6²
Make 48 | 6 × 8, 4 × 12, 96 ÷ 2, 7² − 1
Make 60 | 5 × 12, 4 × 15, 120 ÷ 2, 8² − 4`,
`Sound like numbers | Won, Too, Fore, Ate
Spelt in Roman numerals | Mix, Civil, Vivid, Dim
Numbers jumbled up | Eon, Tow, Net, Neves
Hiding a number | Mit*ten*, St*one*, Ne*two*rk, W*eight*`,
`Right-angled triangle words | Hypotenuse, Opposite, Adjacent, Pythagoras
Ways to move a shape | Rotation, Reflection, Translation, Enlargement
Averages and spread | Mean, Median, Mode, Range
On a calculator | Sin, Cos, Tan, Log`,
`Multiples of 9 | 18, 63, 90, 99
Multiples of 11 | 22, 44, 55, 77
Digits add up to 10 | 19, 28, 109, 118
Prime numbers | 7, 31, 61, 89`,
`Emergency numbers | 999, 911, 112, 000
Boeing planes | 737, 747, 767, 787
Peugeots | 106, 206, 308, 508
Square numbers | 25, 49, 100, 144`,
`Twelve of them | Months, Jurors, Apostles, Star signs
Eight of them | Planets, Spider's legs, Octave notes, Stop sign sides
Seven of them | Dwarfs, Deadly sins, World Wonders, Continents
Four of them | Seasons, Suits, Beatles, Teletubbies`,
`In a fraction or division | Numerator, Denominator, Remainder, Divisor
In algebra | Term, Coefficient, Variable, Expression
On a graph | Axis, Origin, Gradient, Intercept
In statistics | Sample, Mean, Outlier, Quartile`,
`Hiding a length | S*mile*, P*inch*, Vine*yard*, Bare*foot*
Hiding a number | Ca*nine*, Of*ten*, Ph*one*, Fr*eight*
Hiding a weight | B*ounce*, Dia*gram*, But*ton*, Tele*gram*
Hiding money | De*cent*, N*euro*n, B*rand*y, H*yen*a`,
];
// More for practice games.
export const SPARES = [
`Circles | Plate, Wheel, Hula hoop, Coaster
Spheres | Football, Globe, Marble, Orange
Cylinders | Tin of beans, Candle, Toilet roll, Drinks can
Cuboids | Brick, Shoebox, Cereal box, Matchbox`,
`Vitamins | B12, B6, D3, K2
Motorways | M1, M6, M25, M62
Paper sizes | A2, A3, A4, A5
Bands | E17, U2, S Club 7, Blink-182`,
`Kinds of triangle | Scalene, Isosceles, Equilateral, Right-angled
Kinds of quadrilateral | Kite, Rhombus, Trapezium, Parallelogram
Kinds of number | Prime, Square, Whole, Negative
Kinds of graph or chart | Bar, Pie, Line, Scatter`,
`Flag has a star | Vietnam, Somalia, Morocco, Ghana
Flag has a circle | Japan, Bangladesh, Palau, Laos
Flag has a cross | Finland, Norway, Greece, Switzerland
Flag is just stripes | Italy, France, Germany, Ireland`,
`Multiples of 6 | 24, 36, 96, 102
Digits multiply to 24 | 38, 64, 83, 138
Square numbers | 9, 25, 49, 81
Prime numbers | 3, 43, 59, 71`,
`Factors of 20 | 1, 2, 4, 5
Factors of 18 | 3, 6, 9, 18
Multiples of 8 | 24, 56, 80, 96
Prime numbers | 7, 19, 89, 97`,
];
// Grids for special days (puzzle day number → grid). The first hand-made one, on
// 28 December 2026, was before they were all about maths.
export const SPECIAL = {
  362: `Gems | Diamonds, Rubies, Emeralds, Sapphires
In the garden shed | Spades, Rakes, Forks, Shears
Places for a night out | Clubs, Bars, Pubs, Discos
Organs | Hearts, Lungs, Kidneys, Livers`,
};
