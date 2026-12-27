// connbank.js — the hand-made Connections grids, one a day from 28 December 2026.
// Each grid is four lines, easiest group first: "What links them | tile, tile, tile, tile".
// *Stars* mark the part of a tile the link is about; they show up in bold once
// the group is found ("w*eight*"). Every grid is built round a trap: tiles that
// look like a fifth member of another group, or a set that isn't there at all.
// Checked by build/conn-check.mjs (16 different tiles, hidden words really there).
export const GRIDS = [
`Gems | Diamonds, Rubies, Emeralds, Sapphires
In the garden shed | Spades, Rakes, Forks, Shears
Places for a night out | Clubs, Bars, Pubs, Discos
Organs | Hearts, Lungs, Kidneys, Livers`,
`Cheerful | Happy, Jolly, Merry, Glad
Worn out | Sleepy, Weary, Drowsy, Pooped
In a bad mood | Grumpy, Cranky, Ratty, Crabby
Dwarfs | Doc, Dopey, Bashful, Sneezy`,
`Shapes | Square, Triangle, Oval, Hexagon
Fuming | Cross, Livid, Furious, Mad
Tube lines | Circle, Central, Jubilee, Northern
Queens | Victoria, Anne, Mary, Elizabeth`,
`Racket sports | Squash, Badminton, Padel, Pickleball
Ready for bed | Pyjamas, Nightie, Slippers, Robe
Old British money | Shilling, Farthing, Florin, Guinea
Start with a number | *Ten*nis, *One*sie, *Six*pence, *Two*some`,
`US states | Texas, Maine, Ohio, Utah
Fizzy drinks | Fanta, Sprite, Lilt, Tango
Clothes shops | Next, Gap, Zara, Primark
Brands with a number | 7 Up, WD-40, After Eight, Levi's 501`,
`Husbands and wives | Spouse, Partner, Other half, Better half
Famous years | 1066, 1666, 1914, 1969
Adele albums | 19, 21, 25, 30
Taylor Swift albums | 1989, Red, Lover, Folklore`,
`Camera kit | Lens, Flash, Zoom, Shutter
Sea creatures | Squid, Dolphin, Crab, Starfish
Mythical beasts | Dragon, Phoenix, Mermaid, Griffin
Start with how many they have | *Uni*corn, *Bi*cycle, *Tri*pod, *Oct*opus`,
`Superheroes, minus the man | Spider, Iron, Bat, Ant
Tube lines | Bakerloo, Central, Jubilee, Northern
Greek gods | Zeus, Hermes, Ares, Hades
Films missing their number | Apollo, Ocean's, District, Super`,
`Superb | Wonderful, Terrific, Marvellous, Brilliant
Well known | Noted, Renowned, Celebrated, Legendary
Hush-hush | Covert, Undercover, Private, Classified
Famous groups missing their number | Famous, Secret, Fantastic, Magnificent`,
`Baby things | Nappy, Cot, Dummy, Rattle
Fishing kit | Rod, Bait, Net, Reel
Ends of addresses | Lane, Avenue, Street, Drive
Missing their number | Route, Catch, Formula, Area`,
`Tennis | Deuce, Set, Ace, Volley
In a pack of cards | King, Queen, Jack, Joker
Birds | Goose, Swan, Heron, Robin
Nothing at all | Nil, Love, Duck, Zilch`,
`Prison | Nick, Clink, Slammer, Porridge
Luck | Fate, Fortune, Destiny, Karma
Hair | Lock, Curl, Ringlet, Fringe
On a Monopoly board | Jail, Chance, Strand, Mayfair`,
`Metals | Iron, Zinc, Lead, Tin
Fractions | Half, Third, Fifth, Eighth
The Big Bang Theory | Sheldon, Leonard, Howard, Raj
American coins | Quarter, Dime, Nickel, Penny`,
`Nasty | Mean, Cruel, Horrid, Spiteful
What's in fashion | Mode, Style, Trend, Vogue
Kitchen cookers | Range, Oven, Hob, Aga
In the middle | Median, Centre, Halfway, Midpoint`,
`Teeth | Molar, Incisor, Wisdom, Milk
How often? | Always, Rarely, Never, Sometimes
___ box | Post, Juke, Letter, Lunch
Hiding a number | Ca*nine*, Of*ten*, Ph*one*, Fr*eight*`,
`Whizz along | Bolt, Sprint, Race, Hurtle
Cut | Slice, Chop, Hack, Snip
Famous person | Icon, Legend, Idol, Celebrity
Keyboard symbols | Hash, Dash, Star, Slash`,
`Music | Soul, Blues, Funk, Reggae
Party | Bash, Ball, Shindig, Knees-up
Apples | Gala, Braeburn, Pink Lady, Jazz
Units named after people | Newton, Watt, Joule, Ohm`,
`Reality TV | Love Island, Survivor, The Traitors, The Apprentice
Prime Ministers | Boris, Tony, Margaret, Theresa
Panel shows | QI, Taskmaster, Mock the Week, 8 Out of 10 Cats
In Nineteen Eighty-Four | Big Brother, Room 101, Newspeak, Winston`,
`Facial expressions | Frown, Grin, Scowl, Smirk
A tiny bit | Dash, Drop, Smidge, Touch
Wine | Cork, Bottle, Cellar, Grape
Hiding a length | S*mile*, P*inch*, Vine*yard*, Bare*foot*`,
`Strange | Odd, Weird, Peculiar, Curious
Without bumps | Even, Flat, Level, Smooth
All of it | Whole, Total, Complete, Entire
Top quality | Prime, Choice, Select, Finest`,
`Farm animals | Cow, Pig, Sheep, Goat
In the garden | Tree, Lawn, Hedge, Shed
Short names | Bill, Tom, Dan, Rob
___ power | Horse, Flower, Will, Solar`,
`Halloween costumes | Witch, Ghost, Zombie, Mummy
Takeaways | Curry, Kebab, Burger, Chinese
Eight legs | Octopus, Tick, Mite, Tarantula
Hiding pi | S*pi*der, *Pi*zza, *Pi*rate, Scor*pi*on`,
`Hit hard | Pound, Thump, Batter, Hammer
For pancakes | Flour, Eggs, Milk, Lemon
Weights | Ounce, Gram, Stone, Ton
Money | Dollar, Euro, Yen, Rand`,
`Shapes | Circle, Oval, Star, Heart
___ house | Green, Light, Ware, Dog
___brush | Paint, Nail, Air, Under
Things with roots | Tree, Tooth, Hair, Square`,
`Golf | Tee, Bunker, Birdie, Caddie
Snooker balls | Pink, Brown, Black, Green
Done in the past | Drank, Swam, Sang, Flew
Sound like numbers | Won, Too, Fore, Ate`,
`Camping | Rucksack, Stove, Torch, Sleeping bag
Ice cream | Tub, Flake, Scoop, Sprinkles
For the dog | Lead, Collar, Ball, Basket
A number plus one letter | *Ten*t, C*one*, B*one*, H*eight*`,
`TV remote | Mute, Channel, Menu, Rewind
Fingers | Ring, Middle, Little, Thumb
In the castle | Squire, Jester, Knight, Footman
Parts of a book | Volume, Chapter, Page, Index`,
`Nonsense | Tosh, Baloney, Codswallop, Poppycock
Famous Stephens | Fry, Hawking, Mulhern, Graham
Music releases | Album, EP, Mixtape, Remix
Beds | Single, Double, King, Bunk`,
`Take without asking | Nicked, Swiped, Pinched, Lifted
Exhausted | Shattered, Drained, Knackered, Worn out
Mixed up | Muddled, Jumbled, Confused, Tangled
Eggs | Boiled, Fried, Poached, Scrambled`,
`Prime Ministers | Brown, May, Major, Heath
Months | March, June, August, April
In the army | General, Captain, Colonel, Sergeant
Open land | Moor, Common, Meadow, Field`,
`Slow movers | Snail, Tortoise, Slug, Glacier
Places to learn | College, Nursery, University, Academy
Deadly sins | Envy, Greed, Wrath, Sloth
Groups of animals | Pride, School, Murder, Pack`,
`Opera voices | Alto, Soprano, Baritone, Bass
Below the knee | Heel, Arch, Toe, Ankle
Fish | Cod, Perch, Sole, Trout
The Three ___ | Musketeers, Stooges, Amigos, Little Pigs`,
`Clergy | Bishop, Vicar, Priest, Pope
The crow family | Rook, Raven, Jackdaw, Magpie
Sell | Pawn, Flog, Trade, Hawk
Silent first letter | *K*night, *K*nee, *K*not, *W*rist`,
`Dodgy smell | Whiff, Pong, Stink, Niff
A small amount | Hint, Trace, Smidgen, Tad
A sense of style | Class, Flair, Elegance, Panache
The five senses | Sight, Touch, Taste, Smell`,
`Popes | Francis, Benedict, Leo, Pius
Star Wars | Luke, Leia, Han, Finn
Take That | Gary, Mark, Howard, Robbie
The Fab Four | John, Paul, George, Ringo`,
`In the bakery | Scones, Croissants, Doughnuts, Baguettes
Garden birds | Robins, Wrens, Sparrows, Starlings
Bingo calls | Legs eleven, Kelly's eye, Two fat ladies, Key of the door
Counted in nursery rhymes | Blind mice, Little ducks, Blackbirds, Currant buns`,
`On your hand | Thumb, Palm, Knuckle, Nail
Trees | Oak, Ash, Elm, Birch
Gold ___ | Digger, Rush, Medal, Mine
Fish ___ | Cake, Finger, Pond, Tank`,
`Times of day | Morning, Noon, Dusk, Night
Getting your own back | Payback, Vengeance, Retribution, Comeuppance
Men's names | Kevin, Brian, Keith, Barry
Hiding an even | St*even*, S*even*, *Even*ing, R*even*ge`,
`Head | Noggin, Bonce, Nut, Loaf
Hairdos | Plait, Ponytail, Quiff, Fringe
From the baker | Roll, Bap, Bun, Bagel
Money | Dough, Bread, Dosh, Wonga`,
`Winter woollies | Scarf, Beanie, Earmuffs, Jumper
Gone off | Mouldy, Stale, Rancid, Sour
Baby animals | Puppy, Calf, Cub, Foal
Hiding a ten | Kit*ten*, Mit*ten*, Rot*ten*, An*ten*na`,
`Weekdays | Monday, Tuesday, Thursday, Friday
Unlucky | 13, Black cat, Ladder, Broken mirror
Move unsteadily | Stagger, Wobble, Totter, Sway
The Addams Family | Wednesday, Gomez, Morticia, Lurch`,
`Sweets | Starburst, Polo, Haribo, Refreshers
In charge | King, Emperor, Tsar, Sultan
Down the pub | Pool, Darts, Dominoes, Skittles
Things with numbers on | Ruler, Dartboard, Clock, Calendar`,
`Correct | Right, True, Spot on, Accurate
Sharp | Acute, Pointed, Keen, Spiky
A bit slow | Obtuse, Dense, Dim, Thick
You can't help it | Reflex, Blink, Hiccup, Sneeze`,
`School | Desk, Homework, Detention, Register
Shades of red | Scarlet, Crimson, Ruby, Cherry
Eye | Wink, Lash, Iris, Pupil
Bands missing their number | Blink, Maroon, Sum, Level`,
`Long, long time | Age, Era, Century, Forever
Pull | Tug, Drag, Haul, Heave
Tennis | Racket, Umpire, Court, Serve
Numbers, jumbled up | Eon, Tow, Net, Evens`,
`Horse riding | Reins, Stirrups, Bridle, Hooves
Boats | Oar, Sail, Anchor, Rudder
Family | Mummy, Nana, Auntie, Uncle
Hiding an add | L*add*er, S*add*le, P*add*le, D*add*y`,
`Animals' homes | Den, Nest, Burrow, Hive
Rhyme with eight | Skate, Plate, Gate, Bait
Rhyme with nine | Wine, Pine, Sign, Shrine
Rhyme with ten | Hen, Zen, Men, Wren`,
`Fresh | Unused, Recent, Modern, Latest
Bees | Hive, Sting, Buzz, Queen
Fractions | Third, Fifth, Eighth, Tenth
___ moon | Full, New, Half, Honey`,
`Pay attention | Listen, Concentrate, Look, Heed
Celebrations | Carnival, Festival, Parade, Jamboree
Horses | Shire, Shetland, Arabian, Thoroughbred
Fords | Focus, Fiesta, Mustang, Escort`,
`Clouds | Cirrus, Cumulus, Stratus, Nimbus
Fish | Cod, Haddock, Tuna, Plaice
Shades of pink | Coral, Blush, Rose, Salmon
Very happy | Cloud nine, Seventh heaven, Over the moon, Tickled pink`,
`Fizzy drink | Cola, Lemonade, Tonic, Soda
Ice cream | Strawberry, Mint, Pistachio, Chocolate
Good for you | Exercise, Sleep, Vitamins, Fresh air
Coke | Zero, Diet, Cherry, Vanilla`,
`Computers | Laptop, Tablet, Desktop, Server
Swim here | Lido, Sea, Lake, River
In the café | Latte, Mocha, Espresso, Flat white
___ table | Times, Periodic, Coffee, Pool`,
`Star signs | Gemini, Leo, Virgo, Libra
Planets | Venus, Saturn, Neptune, Jupiter
Chocolate | Mars, Galaxy, Milky Way, Twirl
Famous Freddies | Mercury, Krueger, Flintoff, Starr`,
`___ chart | Pie, Bar, Flow, Flip
A piece of cake | Slice, Wedge, Chunk, Portion
On a pizza | Pepperoni, Mushroom, Olives, Ham
Chocolate ___ | Egg, Button, Coin, Mousse`,
`Body parts | Elbow, Arm, Head, Knee
___worm | Book, Earth, Wood, Tape
Lengths | Foot, Mile, Metre, Inch
___stick | Yard, Match, Lip, Chop`,
`Say it again | Parrot, Mimic, Copy, Ape
Light it | Ignite, Spark, Torch, Set fire to
Energy drinks | Monster, Red Bull, Lucozade, Rockstar
From Amazon | Prime, Alexa, Kindle, Echo`,
`Sorts of milk | Oat, Almond, Soya, Skimmed
Have words | Row, Squabble, Bicker, Clash
Meals | Brunch, Dinner, Elevenses, Tea
___ Club | Breakfast, Fight, Book, 1%`,
`Birds of prey | Hawk, Kestrel, Falcon, Buzzard
Nothing special | Standard, Normal, Typical, Ordinary
Noses | Nostril, Sneeze, Snot, Bridge
Golf scores | Birdie, Eagle, Bogey, Par`,
`Not very big | Tiny, Wee, Mini, Minute
Cricket | Over, Wicket, Duck, Innings
Finishing places | First, Second, Third, Last
Stretches of time | Hour, Decade, Century, Fortnight`,
`Give it a stir | Whisk, Beat, Blend, Fold
Polite | Courteous, Gracious, Respectful, Well-mannered
Eye-catching | Bold, Loud, Neon, Dazzling
Spelt in Roman numerals | Mix, Civil, Vivid, Dim`,
`In the pub | Crisps, Quiz, Darts, Landlord
Prizes | Medal, Trophy, Shield, Rosette
A knight's kit | Helmet, Gauntlet, Visor, Chainmail
Recipe measures | Teaspoon, Cup, Pinch, Pint`,
`Music | Note, Chord, Scale, Octave
___ Day | Mother's, Pancake, Sports, Valentine's
Things with layers | Lasagne, Trifle, Cake, Earth
___ ring | Onion, Key, Boxing, Engagement`,
`Green vegetables | Spinach, Broccoli, Cabbage, Sprouts
Hot drinks | Coffee, Cocoa, Mocha, Latte
Six legs | Wasp, Ant, Beetle, Moth
Sound like letters | Bee, Tea, Pea, Queue`,
`Angel | Wings, Harp, Robe, Cloud
Disaster | Ruin, Havoc, Chaos, Mayhem
Time | Week, Month, Year, Decade
Video games | Tetris, Doom, Halo, Fortnite`,
`Material | Leather, Cotton, Denim, Silk
In charge | King, Empress, Sultan, Tsar
Find your way | Map, Sat nav, Signpost, North Star
In a pencil case | Ruler, Compass, Rubber, Sharpener`,
`Tidy | Neat, Spotless, Orderly, Clean
Relationship status | Single, Married, Engaged, Divorced
Hotel rooms | Double, Twin, Suite, Family
Darts | Bullseye, Treble, Checkout, One-eighty`,
`Dog names | Spot, Fido, Rover, Rex
See | Notice, Observe, Glimpse, Spy
Fictional spies | Bond, Bourne, Hunt, English
Tell the time | Sundial, Hourglass, Alarm, Watch`,
`Newspapers | Mirror, Sun, Guardian, Express
Cheeses | Cheddar, Stilton, Brie, Gouda
___ circle | Arctic, Crop, Magic, Dress
___ Square | Times, Trafalgar, Red, Leicester`,
`Two of them | Couple, Pair, Duo, Brace
At the dentist | Filling, Crown, Plaque, Drill
At the zoo | Giraffe, Zebra, Lion, Penguin
Slang for money | Pony, Monkey, Grand, Quid`,
`Rivers | Thames, Severn, Tyne, Trent
Halloween | Ghost, Pumpkin, Zombie, Skeleton
Electricity | Volt, Amp, Plug, Socket
Sound like questions | Watt, Witch, Wear, Wye`,
`Keep going | Continue, Persist, Carry on, Press on
Full ___ | Stop, English, Monty, House
Double ___ | Decker, Dutch, Glazing, Act
Quarter ___ | Final, Back, Pounder, Master`,
`Male animals | Drake, Stallion, Ram, Bull
Dances | Salsa, Tango, Foxtrot, Waltz
Rappers | Eminem, Stormzy, 50 Cent, Jay-Z
Songs with a number | 7 Rings, 500 Miles, Mambo No. 5, One Dance`,
`Good with numbers | Abacus, Till, Accountant, Calculator
Golf clubs | Driver, Putter, Wedge, Wood
Snakes | Adder, Boa, Cobra, Mamba
Monopoly pieces | Iron, Boot, Top hat, Racing car`,
`No use at all | Futile, Vain, Hopeless, Useless
Blast-off | Countdown, Rocket, Launch pad, Astronaut
Board games | Cluedo, Risk, Battleship, Monopoly
Quiz shows | Pointless, Eggheads, The Chase, Mastermind`,
`Boxing | Jab, Uppercut, Ring, Knockout
Peter Pan | Hook, Smee, Wendy, Nana
___ line | Dead, Pipe, Clothes, Punch
___ point | Decimal, Power, Match, Boiling`,
`Rhyme with three | Key, Sea, Knee, Tree
Fruit bits | Pip, Core, Skin, Stalk
Cool down | Fan, Shade, Ice lolly, Air con
___ Age | Stone, Bronze, Ice, Iron`,
`Mammals that swim | Seal, Otter, Whale, Beaver
Lumps | Brick, Slab, Chunk, Hunk
Go after | Tail, Shadow, Track, Hunt
Social media buttons | Like, Follow, Share, Block`,
`Fancy | Swanky, Plush, Ritzy, Lavish
There are five of them | Olympic rings, Senses, Vowels, Toes
In the spice rack | Ginger, Cumin, Nutmeg, Paprika
Spice Girls | Scary, Sporty, Baby, Posh`,
`Famous Five | Julian, Dick, George, Timmy
British kings | Henry, Edward, Charles, William
British queens | Anne, Victoria, Mary, Elizabeth
Thomas's friends | Percy, Gordon, Emily, Toby`,
`Deer | Stag, Fawn, Buck, Roe
Sea life | Eel, Shark, Skate, Squid
A long way off | Remote, Distant, Miles away, Outlying
Do-re-mi, by ear | Doe, Ray, Far, Tea`,
`Things with teeth | Comb, Saw, Zip, Cog
Things with needles | Cactus, Pine tree, Syringe, Compass
Things with keys | Keyboard, Typewriter, Jailer, Florida
Things with scales | Fish, Dragon, Snake, Map`,
];
// Practice only: never dealt as the daily.
export const SPARES = [
`Two of them | Nostrils, Chopsticks, Twins, Earrings
Three of them | Traffic lights, Cricket stumps, Blind mice, Primary colours
Five of them | Olympic rings, Vowels, Spice Girls, Toes
Six of them | Snooker pockets, Guitar strings, Insect legs, Henry's wives`,
`Chess | King, Queen, Bishop, Rook
Star signs | Cancer, Leo, Aries, Scorpio
Eight legs | Spider, Octopus, Tick, Scorpion
Bond films | Skyfall, Goldfinger, Spectre, Octopussy`,
`Flag has a star | Vietnam, Somalia, Morocco, Ghana
Flag has a cross | Finland, Norway, Greece, Switzerland
Flag has a circle | Japan, Bangladesh, Palau, Laos
Flag is just stripes | Italy, France, Germany, Ireland`,
`Vitamins | B12, B6, D3, K2
Motorways | M1, M6, M25, M62
Paper sizes | A2, A3, A4, A5
Bands | E17, U2, S Club 7, Blink-182`,
`Emergency numbers | 999, 911, 112, 000
Boeing planes | 737, 747, 767, 787
Peugeots | 106, 206, 308, 508
Square numbers | 25, 49, 100, 144`,
`Strongholds | Castle, Citadel, Tower, Keep
Flowers | Daisy, Lily, Poppy, Iris
Ballet | Barre, Pointe, Pirouette, Leotard
Start by sounding like a number | *Tu*lip, *Fort*ress, *Tu*tu, *Won*der`,
`Twelve of them | Months, Jurors, Apostles, Star signs
Eight of them | Planets, Spider's legs, Octave notes, Stop sign sides
Seven of them | Dwarfs, Deadly sins, Wonders, Continents
Four of them | Seasons, Suits, Beatles, Teletubbies`,
];
// Grids for special days (puzzle day number → grid).
export const SPECIAL = {
  365: `New Year's Eve | Fireworks, Midnight, Resolution, Hogmanay
Very Scottish | Haggis, Kilt, Bagpipes, Tartan
Fizz | Champagne, Prosecco, Cava, Lemonade
Party ___ | Popper, Hat, Bag, Animal`,
  366: `Resolutions | Join a gym, Read more, Save money, Quit smoking
Morning-after cures | Fry-up, Water, Coffee, Fresh air
First ___ | Aid, Lady, Class, Base
New ___ | York, Zealand, Forest, Orleans`,
};
