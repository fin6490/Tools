// festivebank.js — the festive prompts Deep Dive and Shoal deal on the
// Christmas and New Year days (puzzle days from js/festive.js). Same shape as
// build/divebank.mjs: six comma-separated rarity tiers, 0 = what nearly everyone says
// … 5 = the rarest. They only seed the rarity: the crowd's answers take over,
// and an unlisted answer is checked automatically. Each list is dealt in place
// of that many general-knowledge prompts of the same level, so the daily still
// ramps up and keeps its two maths prompts.
export const FESTIVE_DIVE = {
  // ===== Christmas Eve =====
  358: [
    { lvl: 1, text: "Name a Christmas film", example: "e.g. Elf, Home Alone…", g: [
      "Elf, Home Alone, Love Actually, The Grinch, How the Grinch Stole Christmas, Die Hard",
      "The Polar Express, Polar Express, The Holiday, The Muppet Christmas Carol, Muppet Christmas Carol, Miracle on 34th Street, It's a Wonderful Life, The Snowman, Arthur Christmas, Klaus, The Santa Clause, Santa Clause, Jingle All the Way, Nativity, Home Alone 2, Home Alone 2: Lost in New York",
      "Scrooged, A Christmas Carol, Bad Santa, The Nightmare Before Christmas, Nightmare Before Christmas, Gremlins, Four Christmases, Last Christmas, Fred Claus, Christmas with the Kranks, National Lampoon's Christmas Vacation, Christmas Vacation, Krampus, Noelle, The Christmas Chronicles, Frozen",
      "White Christmas, Holiday Inn, A Christmas Story, Scrooge, Get Santa, Love the Coopers, Office Christmas Party, Daddy's Home 2, The Family Stone, Joyeux Noel, The Man Who Invented Christmas, Violent Night, Spirited, The Santa Clause 2, The Santa Clause 3, The Christmas Chronicles 2, Nativity 2, Nativity 3, A Christmas Prince, The Princess Switch, The Night Before, Deck the Halls, A Bad Moms Christmas, Red One, A Charlie Brown Christmas, Father Christmas, The Snowman and the Snowdog, Jack Frost",
      "Tokyo Godfathers, Carol, Black Christmas, Rare Exports, Better Watch Out, The Bishop's Wife, Remember the Night, Batman Returns, Eyes Wide Shut, Edward Scissorhands, Trading Places, Lethal Weapon, The Holdovers, The Family Man, Surviving Christmas, Just Friends, Holidate, Love Hard, Let It Snow, Happiest Season, Falling for Christmas, The Knight Before Christmas, Jingle Jangle, Candy Cane Lane, Hot Frosty, That Christmas, Santa Paws, The Preacher's Wife, Meet Me in St. Louis, Mickey's Christmas Carol, Frosty the Snowman, Rudolph the Red-Nosed Reindeer, Olaf's Frozen Adventure, The Nutcracker and the Four Realms, Your Christmas or Mine",
      "Christmas in Connecticut, The Shop Around the Corner, Fanny and Alexander, Babes in Toyland, Ernest Saves Christmas, Santa Claus Conquers the Martians, Prancer, Kiss Kiss Bang Bang, The Lion in Winter, Christmas in Scotland, Christmas in the Highlands, A Merry Scottish Christmas, A Castle for Christmas, Operation Christmas Drop, Single All the Way, Last Train to Christmas, Anna and the Apocalypse, Unaccompanied Minors, The Christmas Candle, This Christmas, A Biltmore Christmas",
    ] },
    { lvl: 1, text: "Name one of Santa's reindeer", example: "e.g. Rudolph…", g: [
      "Rudolph, Rudolf",
      "Dasher, Dancer, Prancer, Vixen, Comet, Cupid",
      "Donner, Donder, Blitzen, Blixem",
      "Clarice, Olive, Olive the Other Reindeer",
      "Robbie, Robbie the Reindeer, Sven",
      "Arrow, Lightning, Snowball",
    ] },
    { lvl: 2, text: "Name a gift from The Twelve Days of Christmas", example: "e.g. five gold rings…", g: [
      "Partridge in a pear tree, a partridge in a pear tree, partridge, five gold rings, gold rings",
      "Turtle doves, two turtle doves, French hens, three French hens, calling birds, four calling birds",
      "Geese a-laying, six geese a-laying, geese, swans a-swimming, seven swans a-swimming, swans, drummers drumming, twelve drummers drumming, drummers",
      "Maids a-milking, eight maids a-milking, maids, lords a-leaping, ten lords a-leaping, lords, ladies dancing, nine ladies dancing, ladies",
      "Pipers piping, eleven pipers piping, pipers, pear tree",
      "Colly birds, four colly birds, collie birds",
    ] },
  ],
  // ===== Christmas Day =====
  359: [
    { lvl: 1, text: "Name a Christmas song", example: "e.g. Last Christmas, Jingle Bells…", g: [
      "All I Want for Christmas Is You, Last Christmas, Jingle Bells",
      "Fairytale of New York, Merry Christmas Everyone, Do They Know It's Christmas, Driving Home for Christmas, Rockin' Around the Christmas Tree, Silent Night, White Christmas, Santa Tell Me, It's Beginning to Look a Lot Like Christmas, Feliz Navidad, Step into Christmas, Merry Xmas Everybody",
      "Jingle Bell Rock, Let It Snow, Santa Claus Is Coming to Town, Santa Claus Is Comin' to Town, Rudolph the Red-Nosed Reindeer, Wonderful Christmastime, Happy Xmas (War Is Over), I Wish It Could Be Christmas Everyday, Stop the Cavalry, Walking in the Air, Mistletoe and Wine, Underneath the Tree, Sleigh Ride, Deck the Halls, We Wish You a Merry Christmas",
      "Frosty the Snowman, Little Drummer Boy, Christmas Wrapping, Lonely This Christmas, Mary's Boy Child, 2000 Miles, Thank God It's Christmas, Do You Hear What I Hear, Winter Wonderland, Have Yourself a Merry Little Christmas, Baby It's Cold Outside, Blue Christmas, Mistletoe, Christmas Lights, Santa Baby, One More Sleep",
      "Ding Dong Merrily on High, Good King Wenceslas, In the Bleak Midwinter, Hark the Herald Angels Sing, O Come All Ye Faithful, The Holly and the Ivy, While Shepherds Watched, Away in a Manger, Once in Royal David's City, Joy to the World, The First Noel, O Holy Night",
      "Christmas Time (Don't Let the Bells End), A Spaceman Came Travelling, I Believe in Father Christmas, Merry Christmas Darling, Christmas in Hollis, Gaudete, Wombling Merry Christmas, Christmas Alphabet, Coventry Carol",
    ] },
    { lvl: 1, text: "Name something you eat or drink at Christmas", example: "e.g. turkey, mince pies…", g: [
      "Turkey, Christmas pudding, mince pies, mince pie",
      "Roast potatoes, Brussels sprouts, sprouts, pigs in blankets, stuffing, gravy, Christmas cake, chocolate, mulled wine, Yule log",
      "Cranberry sauce, parsnips, carrots, eggnog, Quality Street, Celebrations, Roses, Baileys, sherry, champagne, prosecco, stollen, gingerbread, candy canes, candy cane, trifle",
      "Bread sauce, Yorkshire puddings, Yorkshire pudding, panettone, chocolate orange, Terry's Chocolate Orange, Toblerone, cheese board, Stilton, satsumas, satsuma, clementines, red cabbage, gammon, ham, pavlova, nut roast, Beef Wellington, port, Snowball",
      "Goose, Advocaat, brandy butter, brandy sauce, Twiglets, Matchmakers, After Eights, Turkish delight, dates, figs, chestnuts, marzipan, Christmas ham",
      "Figgy pudding, wassail, Lebkuchen, Gluhwein, Buche de Noel, Pfeffernusse, tamales, Kransekake, sugar plums, plum pudding, frumenty",
    ] },
    { lvl: 2, text: "Name a word that can follow \"Christmas\"", example: "e.g. Christmas tree…", exact: true, g: [
      "Tree, Day, Eve",
      "Card, Cake, Pudding, Dinner, Present, Jumper, Carol, Party",
      "Cracker, Stocking, Lights, Market, List, Spirit, Song, Film, Movie, Number One, Holiday, Holidays, Shopping, Wreath",
      "Island, Special, Advert, Pie, Morning, Story, Lunch, Decorations, Break, Bonus, Ham",
      "Truce, Star, Rose, Hamper, Log, Bells, Cactus, Fair, Club",
      "Tide, Pickle, Beetle, Fern, Tree Worm, Oratorio, Seal, Pageant",
    ] },
  ],
  // ===== Boxing Day =====
  360: [
    { lvl: 1, text: "Name a board game you might play at Christmas", example: "e.g. Monopoly…", g: [
      "Monopoly, Scrabble, Cluedo, Clue",
      "Trivial Pursuit, Chess, Pictionary, Articulate, Risk, Guess Who, Connect Four, Connect 4, Operation, Mouse Trap, Jenga, Snakes and Ladders, Ludo, Buckaroo, Kerplunk, Frustration, Sorry",
      "Catan, Settlers of Catan, Backgammon, Draughts, Checkers, Battleship, Battleships, Game of Life, The Game of Life, Twister, Boggle, Yahtzee, Rummikub, Cranium, Taboo, Hungry Hippos, Hungry Hungry Hippos, Downfall",
      "Ticket to Ride, Carcassonne, Pandemic, Codenames, Dixit, Linkee, Logo, Blokus, Mastermind, Othello, Reversi, Stratego, Hotel, Escape room",
      "Go, Mahjong, Dominoes, Cribbage, Mancala, Wingspan, Azul, Splendor, Scattergories, Balderdash, 7 Wonders",
      "Diplomacy, Twilight Imperium, Agricola, Terraforming Mars, Gloomhaven, Nine Men's Morris, Halma, Chinese Checkers, Pente, Shogi",
    ] },
    { lvl: 1, text: "Name something you might find in a Christmas stocking", example: "e.g. a satsuma…", g: [
      "Chocolate, sweets, satsuma, orange, socks",
      "Chocolate coins, selection box, toy, toys, candy cane, book, pens, bath bomb, lip balm, gift card",
      "Tangerine, clementine, nuts, walnuts, coal, lump of coal, puzzle, yo-yo, playing cards, slime, keyring, stickers, gloves, toothbrush, notebook",
      "Rubik's cube, Lego, Pokemon cards, nail varnish, hair bobbles, scrunchies, torch, bubbles, kazoo, whistle, rubber duck, glow sticks, magic trick, marbles, crayons",
      "Batteries, Pez, Slinky, harmonica, spinning top, Tamagotchi, Etch A Sketch, bouncy ball, joke book, sparklers",
      "Pomegranate, sixpence, sugar mouse, gold coin, penny whistle, apple",
    ] },
    { lvl: 2, text: "Name a number linked to Christmas", example: "e.g. 12 days of Christmas…", g: [
      "12, twelve days of Christmas, 25, 25th December, 25 December",
      "3, three wise men, three kings, 24, 24 days of advent, 8, eight reindeer, 9, nine reindeer, 5, five gold rings",
      "34, Miracle on 34th Street, 26, 26th December, Boxing Day, 2, two turtle doves, 4, four calling birds, four advent candles, 1, one horse open sleigh",
      "6, 6th January, Epiphany, 10, ten lords a-leaping, 11, eleven pipers piping, 7, seven swans a-swimming, 4 ghosts, 23",
      "364, 364 gifts, 78, 1843, A Christmas Carol, 1914, Christmas truce, 1223",
      "1647, 1818, 1847, 1957",
    ] },
  ],
  // ===== New Year's Eve =====
  365: [
    { lvl: 1, text: "Name a New Year's resolution", example: "e.g. go to the gym…", g: [
      "Lose weight, go to the gym, exercise more, eat healthier, diet",
      "Save money, quit smoking, stop smoking, drink less, read more, learn a language, get fit, Dry January, sleep more, drink more water, be happier, travel more",
      "Learn an instrument, learn guitar, learn piano, run a marathon, Veganuary, go vegan, less screen time, spend less time on my phone, get a new job, be more organised, stop procrastinating, meditate, walk more, 10000 steps, wake up earlier, cook more",
      "Keep a diary, journal, volunteer, learn to code, learn to swim, declutter, stop swearing, call family more, start a business, write a book, do yoga, couch to 5k, floss, stop biting my nails, make new friends",
      "Learn to juggle, read 52 books, climb a mountain, Three Peaks, learn sign language, cold showers, solve a Rubik's cube, grow vegetables, take up knitting, no new clothes",
      "Learn calligraphy, learn Esperanto, swim the Channel, visit every continent, learn Latin, memorise pi, learn origami",
    ] },
    { lvl: 1, text: "Name something you might see or hear at midnight on New Year's Eve", example: "e.g. fireworks…", g: [
      "Fireworks, countdown, the countdown, Big Ben",
      "Auld Lang Syne, champagne, a kiss, kissing, party, Jools Holland, Hootenanny, Times Square, ball drop, confetti, party poppers, cheering",
      "Sparklers, London Eye, Sydney Harbour Bridge, singing, hugging, clinking glasses, a toast, church bells, bells, party hats, balloons, prosecco",
      "First footing, Hogmanay, Edinburgh, bagpipes, the Thames, pots and pans, crackers, streamers, kazoo, party horns, glitter, drone show, drones",
      "Twelve grapes, 12 grapes, grapes, lanterns, ship horns, foghorns, car horns, a gong, dogs barking",
      "Hogmanay fireballs, fireball swinging, Stonehaven, Joya no Kane, temple bells, 108 bells, smashing plates",
    ] },
    { lvl: 2, text: "Name a word that can go before \"year\"", example: "e.g. leap year…", exact: true, g: [
      "New, Leap, Next, Last",
      "Gap, Light, School, This",
      "Financial, Tax, Academic, Calendar, Lunar, Solar, Good, Bad, Happy New",
      "Sidereal, Fiscal, Dog, Freshman, Sophomore, Junior, Senior, Election, Golden",
      "Tropical, Julian, Gregorian, Jubilee, Sabbatical, Banner, Vintage, Bumper, Off, Record",
      "Anomalistic, Galactic, Platonic, Great, Hijri, Draconic",
    ] },
  ],
  // ===== New Year's Day =====
  366: [
    { lvl: 1, text: "Name a film, song or TV show with a year in its title", example: "e.g. 1917…", g: [
      "1917, 2012, 2001: A Space Odyssey, 2001",
      "Nineteen Eighty-Four, 1984, Summer of '69, Summer of 69, 1999, Blade Runner 2049, Wonder Woman 1984",
      "1985, 1883, 1923, The Class of '92, Class of 92, 1492: Conquest of Paradise, 10000 BC, 2046, Space: 1999",
      "1941, 1979, In the Year 2525, 2010: The Year We Make Contact, 1776",
      "1922, 11.22.63, 11/22/63, Fear Street 1994, Fear Street 1978, Fear Street 1666, 1900",
      "Novecento, 1612, 1898, 1408",
    ] },
    { lvl: 1, text: "Name something people do on New Year's Day", example: "e.g. have a lie-in…", g: [
      "Sleep, lie in, have a lie-in, recover, hangover, nurse a hangover",
      "Go for a walk, walk, start resolutions, start my resolutions, New Year's Day swim, watch TV, eat leftovers, family dinner, go to the gym, roast dinner, watch football",
      "Make resolutions, parkrun, run, sales, the sales, January sales, shopping, tidy up, take down the decorations, Rose Parade, New Year's Day parade, parade, Vienna New Year's Concert, call family",
      "Polar bear plunge, Loony Dook, sea swim, sea dip, detox, start Dry January, start Veganuary, jigsaw, crossword, board games, go to church",
      "Darts, ski jumping, Four Hills, hair of the dog, Bloody Mary, black-eyed peas, lentils",
      "Hoppin' John, mochi, osechi, hatsumode, first sunrise",
    ] },
    { lvl: 2, text: "Name a word that can follow \"New\"", example: "e.g. New York…", exact: true, g: [
      "Year, York, Zealand",
      "Jersey, Orleans, Mexico, Delhi, Age, Moon, Look, Wave, Born, Testament, Order",
      "Hampshire, Forest, Guinea, South Wales, England, Deal, Media, Romantic, Balance, Edition, Generation, World, Home, Labour, Year's Eve, Year's Day",
      "Caledonia, Brunswick, Haven, Malden, Romney, Scientist, Statesman, Girl, Amsterdam, Hope, Speak, Money, Normal, Leaf, Blood, Kids on the Block",
      "Brighton, Lanark, Quay, Cross, Street, Square, Kingdom, Atheism, Criticism, Coke, Formula, Town",
      "Hebrides, Siberia, Holland, Granada, Spain, Albion, Sweden, Netherland, Caledonian",
    ] },
  ],
};

export const FESTIVE_SHOAL = {
  358: [
    { lvl: 1, text: "Name a Christmas decoration", example: "Think like the crowd…", g: [
      "Tinsel, baubles, bauble, Christmas tree, tree, fairy lights, lights",
      "Star, angel, wreath, stocking, stockings, garland, mistletoe, holly, candles",
      "Paper chains, snowflakes, nativity scene, nativity, pine cones, advent candle, snow globe, elf on the shelf, ornament, reindeer",
      "Poinsettia, ivy, centrepiece, tree skirt, inflatable Santa, icicle lights, bells",
      "Christingle, Moravian star, gingerbread house, paper lanterns, popcorn garland, Dala horse",
      "Pickle ornament, glass pickle, Advent wreath, tomte, straw goat, Yule goat",
    ] },
    { lvl: 2, text: "Name a Christmas character", example: "Think like the crowd…", g: [
      "Santa, Santa Claus, Father Christmas, Rudolph",
      "Elf, elves, Frosty the Snowman, Frosty, The Grinch, Grinch, Scrooge, Ebenezer Scrooge, Mrs Claus, The Snowman, Snowman, Jack Frost",
      "Buddy the Elf, Buddy, Kevin McCallister, Kevin, Tiny Tim, Jesus, Baby Jesus, Mary, Joseph, Jack Skellington, Cindy Lou Who, Gingerbread Man, Nutcracker, Olaf",
      "Bob Cratchit, Jacob Marley, Marley, wise men, shepherds, Krampus, Hans Gruber, John McClane, Sugar Plum Fairy, Clara, Max, Kris Kringle",
      "Ghost of Christmas Past, Ghost of Christmas Present, Ghost of Christmas Yet to Come, Angel Gabriel, Gabriel, Herod, La Befana, Befana, Saint Nicholas, St Nicholas, Sinterklaas, Christkind",
      "Ded Moroz, Snegurochka, Joulupukki, Gryla, Yule Lads, Yule Cat",
    ] },
  ],
  359: [
    { lvl: 1, text: "Name something you'd find in a Christmas cracker", example: "Think like the crowd…", g: [
      "Paper hat, hat, paper crown, crown, joke, a joke",
      "Toy, small toy, gift, snap, prize",
      "Riddle, fortune fish, fish, puzzle, keyring, comb, tape measure, mini screwdriver, motto, nail clippers",
      "Spinning top, dice, playing cards, golf tee, bottle opener, ring, paperclip, tiddlywinks, magnifying glass, sewing kit, whistle, pencil sharpener",
      "Shoehorn, moustache, fake moustache, bracelet, ball, mini pack of cards",
      "Sixpence, love message, tiny bow tie, origami",
    ] },
    { lvl: 2, text: "Name a present you might get for Christmas", example: "Think like the crowd…", g: [
      "Socks, chocolate, money, cash",
      "Gift card, voucher, phone, video game, book, perfume, clothes, pyjamas, toys, Lego, jumper, Christmas jumper",
      "Headphones, AirPods, smartwatch, console, PlayStation, Xbox, Nintendo Switch, bike, slippers, makeup, jewellery, watch, candle, bath set, aftershave",
      "Tablet, iPad, laptop, Kindle, scarf, gloves, wallet, handbag, jigsaw, board game, mug, dressing gown, speaker, camera, trainers",
      "Drone, Rubik's cube, telescope, record player, vinyl, sewing machine, lump of coal, coal, puppy, kitten, VR headset",
      "Pony, car, a house, holiday, a star named after you",
    ] },
  ],
  360: [
    { lvl: 1, text: "Name something people do on Boxing Day", example: "Think like the crowd…", g: [
      "Shopping, sales, the sales, Boxing Day sales, eat leftovers, leftovers, football, watch football",
      "Sleep, relax, go for a walk, walk, visit family, see family, watch TV, watch films, play games, board games, turkey sandwiches",
      "Horse racing, racing, King George, hunt, Boxing Day hunt, Boxing Day dip, swim, sea swim, pantomime, panto, cricket, Boxing Day Test, return presents, tidy up",
      "Darts, rugby, Sydney to Hobart, ice skating, cinema, turkey curry, bubble and squeak, gym, detox, jigsaw",
      "St Stephen's Day, Wren Day, Junkanoo, Christmas boxes, volunteer",
      "Hunting the wren, Wren boys, mummers, mumming",
    ] },
    { lvl: 2, text: "Name a Christmas carol", example: "Think like the crowd…", g: [
      "Silent Night, Away in a Manger, Jingle Bells",
      "O Come All Ye Faithful, Hark the Herald Angels Sing, We Wish You a Merry Christmas, Deck the Halls, Once in Royal David's City, Joy to the World, The First Noel, Good King Wenceslas, O Little Town of Bethlehem, Ding Dong Merrily on High, While Shepherds Watched",
      "God Rest Ye Merry Gentlemen, The Holly and the Ivy, In the Bleak Midwinter, We Three Kings, Little Donkey, Little Drummer Boy, O Holy Night, Angels from the Realms of Glory, It Came Upon the Midnight Clear",
      "Coventry Carol, Gaudete, The Twelve Days of Christmas, Twelve Days of Christmas, Good Christian Men Rejoice, See Amid the Winter's Snow, I Saw Three Ships, Unto Us a Boy Is Born",
      "Carol of the Bells, Personent Hodie, Infant Holy, Tomorrow Shall Be My Dancing Day, Sussex Carol, Cherry Tree Carol, Past Three O'Clock",
      "The Boar's Head Carol, Wexford Carol, Huron Carol, Adam Lay Ybounden, Corpus Christi Carol",
    ] },
  ],
  365: [
    { lvl: 1, text: "Name something you'd find at a New Year's Eve party", example: "Think like the crowd…", g: [
      "Fireworks, party poppers, balloons, music, food",
      "Confetti, streamers, party hats, hats, countdown, a countdown, dancing, snacks, crisps, drinks, friends, family, games, sparklers, cake",
      "Glitter, a DJ, DJ, karaoke, fairy lights, lights, pizza, sausage rolls, a clock, clock, TV, Big Ben on TV, sweets, chocolate, fizzy drinks, banners",
      "Noisemakers, party horns, kazoos, Auld Lang Syne, photo booth, disco ball, glow sticks, a buffet, buffet, punch, mocktails, board games, quiz",
      "Lanterns, wishes, resolutions list, piñata, poppers, tiaras, 2027 glasses, number balloons, a gong",
      "Twelve grapes, first footer, black bun, shortbread, lump of coal, a piece of coal",
    ] },
    { lvl: 2, text: "Name a place famous for its New Year celebrations", example: "Think like the crowd…", g: [
      "London, New York, Times Square, Sydney",
      "Edinburgh, Paris, Dubai, Las Vegas, Rio, Rio de Janeiro, Big Ben, Sydney Harbour",
      "Berlin, Hong Kong, Tokyo, Reykjavik, Amsterdam, Copacabana, Burj Khalifa, Singapore, Madrid, Scotland, Australia, Vienna, Rome, Toronto, Auckland",
      "Prague, Copenhagen, Venice, Honolulu, Hawaii, Miami, Cape Town, Bangkok, Taipei, Taipei 101, Moscow, Red Square, Seoul, New Zealand",
      "Kiribati, Christmas Island, Samoa, Tonga, Valparaiso, Funchal, Madeira, Puerta del Sol, Stonehaven, Comrie",
      "Baker Island, Howland Island, American Samoa, Chatham Islands, Gisborne",
    ] },
  ],
  366: [
    { lvl: 1, text: "Name a month of the year", example: "Think like the crowd…", exact: true, g: [
      "January, December",
      "July, August, May, June",
      "March, April, October",
      "September, November, February",
      "Ramadan, Muharram, Nisan, Tishrei",
      "Thermidor, Brumaire, Germinal, Floreal",
    ] },
    { lvl: 2, text: "Name something that happens once a year", example: "Think like the crowd…", g: [
      "Christmas, birthday, my birthday, New Year, New Year's Eve",
      "Easter, Halloween, Valentine's Day, summer holidays, Bonfire Night, Mother's Day, Father's Day, Thanksgiving, Christmas Day, Wimbledon, Super Bowl, Diwali, anniversary, Pancake Day, Shrove Tuesday",
      "Eurovision, the Oscars, Oscars, Glastonbury, Comic Relief, Children in Need, tax return, MOT, Black Friday, Boxing Day, Red Nose Day, Grand National, Boat Race, FA Cup final, Tour de France, Notting Hill Carnival, Chinese New Year, Lunar New Year, Hanukkah, St Patrick's Day, April Fools' Day, Remembrance Day",
      "Hogmanay, Burns Night, Pride, Ramadan, summer solstice, winter solstice, Met Gala, Brit Awards, Ballon d'Or, Nobel Prize, Mercury Prize, Chelsea Flower Show, Edinburgh Fringe, King's Speech, Trooping the Colour",
      "Perihelion, aphelion, Groundhog Day, Burning Man, Coachella, Hajj, Passover, Yom Kippur, Holi, Vaisakhi",
      "Cheese rolling, Cooper's Hill, Up Helly Aa, La Tomatina, running of the bulls, bog snorkelling, Pooh Sticks Championship",
    ] },
  ],
};
