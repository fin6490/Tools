// festivebank.js — the festive prompts Deep Dive and Shoal dealt on 24 to 26
// December 2026 (puzzle days 358 to 360), kept for the archive. Same shape as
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
};
