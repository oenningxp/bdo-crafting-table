const RECIPES=`
Clear Liquid Reagent|Reagent|Beginner 1|400|1 Wild Grass/Weeds; 1 Sunrise Herb; 1 Salt; 1 Purified Water
Pure Powder Reagent|Reagent|Beginner 1|400|1 Wild Grass/Weeds; 1 Silver Azalea; 1 Sugar; 1 Purified Water
Antidote Elixir|Elixir|Beginner 1|400|1 Pure Powder Reagent; 1 Wild Grass; 2 Pig Blood; 3 Olive Oil
Elixir of Burn Removal|Elixir|Beginner 1|400|1 Clear Liquid Reagent; 1 Purified Water; 2 Fruits (any); 2 Wild Grass
Elixir of Hemostasis|Elixir|Beginner 1|400|1 Pure Powder Reagent; 1 Cloud Mushroom; 1 Ash Sap; 3 Purified Water
Defense Elixir|Elixir|Beginner 1|460|1 Clear Liquid Reagent; 6 Ash Sap; 5 Pig Blood; 3 Purified Water
Elixir of Concentration|Elixir|Beginner 1|460|1 Clear Liquid Reagent; 3 Cloud Mushroom; 2 Wild Grass; 3 Bear Blood
Elixir of Endurance|Elixir|Beginner 1|460|1 Pure Powder Reagent; 2 Dwarf Mushroom; 5 Birch Sap; 4 Bear Blood
Elixir of Energy|Elixir|Beginner 1|460|1 Pure Powder Reagent; 4 Fox Blood; 3 Purified Water; 2 MP Potion (Small)
Elixir of Life|Elixir|Beginner 1|460|1 Pure Powder Reagent; 3 Silver Azalea; 5 Fox Blood; 3 HP Potion (Small)
Elixir of Mentality|Elixir|Beginner 1|460|1 Clear Liquid Reagent; 4 Ash Sap; 3 Purified Water; 3 MP Potion (Small)
Elixir of Resistance|Elixir|Beginner 1|460|3 Cloud Mushroom; 1 Birch Sap; 7 Wolf Blood; 3 Purified Water
Elixir of Seal|Elixir|Beginner 1|460|3 Dwarf Mushroom; 1 Birch Sap; 4 Wolf Blood; 5 Purified Water
Elixir of Will|Elixir|Beginner 1|460|1 Pure Powder Reagent; 4 Sunrise Herb; 6 Wolf Blood; 3 Purified Water
Elixir of Wings|Elixir|Beginner 1|460|2 Silver Azalea; 1 Ash Sap; 4 Bear Blood; 5 Purified Water
Resurrection Elixir|Elixir|Beginner 1|460|1 Clear Liquid Reagent; 3 Sunrise Herb; 3 Purified Water; 2 HP Potion (Small)
Imperfect Alchemy Stone of Destruction|Alchemy Stone|Beginner 1||10 Shining Powder; 3 Sinner's Blood; 5 Powder of Time; 10 Pure Powder Reagent; 10 Clear Liquid Reagent
Imperfect Alchemy Stone of Life|Alchemy Stone|Beginner 1||10 Shining Powder; 3 Sinner's Blood; 5 Powder of Time; 10 Pure Powder Reagent; 10 Clear Liquid Reagent
Imperfect Alchemy Stone of Protection|Alchemy Stone|Beginner 1||3 Sinner's Blood; 10 Shining Powder; 5 Powder of Time; 10 Pure Powder Reagent; 10 Clear Liquid Reagent
Essence of Tunta|Special|Beginner 1||50 Fruit of Nature; 50 Refined Delotia Reagent; 50 Fine Lightweight Plume; 10 Black Gem Fragment; 2 Kzarka's Latent Aura
Dragon's Tears|Special|Beginner 1||50 Purified Water; 50 Clear Liquid Reagent; 50 Everlasting Herb; 50 Trace of Nature; 4 Magical Shard
Miloberry's Apu Apu Waterstarwort|Special|Beginner 1||1 Dead Tree Essence; 10 Fairy Powder; 10 Essence of Liquor; 10 Spirit's Leaf
Special Honey Jar|Special|Beginner 1||2 Top-Quality Cooking Honey; 5 Fruit of Nature; 1 Essence of Liquor; 2 Purified Water
Helix Elixir|Elixir|Apprentice 1||6 Thuja Sap; 3 Monk's Branch; 2 Clown's Blood; 2 Powder of Flame; 3 Purified Water
Clown's Blood|Blood|Apprentice 1|800|1 Spirit's Leaf; 1 Powder of Darkness; 1 Clear Liquid Reagent; 2 Wolf Blood
Gem Polisher|Reagent|Apprentice 1|800|1 Pure Powder Reagent; 4 Processed Coal; 2 Trace of Nature; 6 Purified Water
Leather Glaze|Reagent|Apprentice 1|800|1 Clear Liquid Reagent; 3 Maple Sap; 3 Trace of Nature; 2 Powder of Darkness
Legendary Beast's Blood|Blood|Apprentice 1|800|1 Spirit's Leaf; 1 Trace of Nature; 1 Pure Powder Reagent; 2 Lizard Blood
Metal Solvent|Reagent|Apprentice 1|800|1 Clear Liquid Reagent; 3 Melted Iron Shard; 4 Rough Stone; 2 Trace of Nature
Plywood Hardener|Reagent|Apprentice 1|800|1 Pure Powder Reagent; 3 Bloody Tree Knot; 4 Fir Sap; 3 Trace of Nature
Sinner's Blood|Blood|Apprentice 1|800|1 Bloody Tree Knot; 1 Powder of Flame; 1 Clear Liquid Reagent; 2 Pig Blood/Deer Blood/Sheep Blood
Tyrant's Blood|Blood|Apprentice 1|800|1 Monk's Branch; 1 Trace of Nature; 1 Pure Powder Reagent; 2 Bear Blood
Whale Tendon Potion|Potion|Apprentice 1|800|1 Blue Whale Tendon; 3 HP Potion (Medium); 3 MP Potion (Medium); 8 Purified Water
Wise Man's Blood|Blood|Apprentice 1|800|1 Monk's Branch; 1 Trace of Nature; 1 Clear Liquid Reagent; 2 Fox Blood
Essence of Nature|Essence|Apprentice 1|900|2 Fruit of Nature; 3 Fortune Teller Mushroom; 4 Maple Sap; 2 Trace of Nature
Elixir of Amity|Elixir|Apprentice 1|920|1 Legendary Beast's Blood; 5 Fire Flake Flower; 6 Ash Sap; 3 Black Stone Powder
Elixir of Demihuman Hunt|Elixir|Apprentice 1|920|1 Sinner's Blood; 4 Arrow Mushroom; 4 Fir Sap; 3 Black Stone Powder
Elixir of Human Hunt|Elixir|Apprentice 1|920|1 Clown's Blood; 4 Fortune Teller Mushroom; 4 Maple Sap; 3 Black Stone Powder
Elixir of Shock|Elixir|Apprentice 1|920|1 Clown's Blood; 5 Tiger Mushroom; 7 Cedar Sap; 3 Powder of Time
Elixir of Spells|Elixir|Apprentice 1|920|1 Tyrant's Blood; 5 Fire Flake Flower; 3 Maple Sap; 2 Powder of Darkness
Elixir of Swiftness|Elixir|Apprentice 1|920|1 Legendary Beast's Blood; 5 Arrow Mushroom; 5 Birch Sap; 2 Powder of Darkness
Elixir of Time|Elixir|Apprentice 1|920|1 Wise Man's Blood; 6 Fire Flake Flower; 2 Powder of Time; 5 Maple Sap
Elixir of Training|Elixir|Apprentice 1|920|1 Legendary Beast's Blood; 7 Silver Azalea; 4 Pine Sap; 2 Powder of Rifts
Elixir of Wind|Elixir|Apprentice 1|920|1 Wise Man's Blood; 5 Fortune Teller Mushroom; 5 Pine Sap; 2 Powder of Darkness
EXP Elixir|Elixir|Apprentice 1|920|1 Clown's Blood; 7 Dry Mane Grass; 5 Pine Sap; 2 Powder of Flame
Looney Elixir|Elixir|Apprentice 1|920|4 Moss Tree Sap; 2 Volcanic Umbrella Mushroom; 3 Powder of Flame; 5 Red Tree Lump; 1 Violet Flower
Weenie Elixir|Elixir|Apprentice 1|920|4 Moss Tree Sap; 2 Blue Umbrella Mushroom; 3 Powder of Time; 5 Monk's Branch; 1 Sky Blue Flower
Worker's Elixir|Elixir|Apprentice 1|920|1 Sinner's Blood; 6 Silver Azalea; 4 Ash Sap; 2 Powder of Flame
Magic Crystal of Infinity - Adamantine|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Nature - Adamantine; 1 Fruit of Nature; 2 Sapphire; 3 Silver Azalea; 1 Gemstones
Magic Crystal of Infinity - Agility|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Enchantment - Agility; 1 Fruit of Nature; 4 Cloud Mushroom; 2 Melted Silver Shard; 1 Gemstones
Magic Crystal of Infinity - Armor|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Abundance - Armor; 1 Fruit of Nature; 3 Translucent Crystal; 4 Ash Sap; 1 Gemstones
Magic Crystal of Infinity - Ascension|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Nature - Ascension; 1 Fruit of Nature; 1 Topaz; 3 Fire Flake Flower; 1 Gemstones
Magic Crystal of Infinity - Assault|Magic Crystal|Apprentice 1|800|1 Magic Crystal of the Sun - Assault; 1 Fruit of Nature; 2 Emerald; 5 Fox Blood; 1 Gemstones
Magic Crystal of Infinity - Carnage|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Crimson Flame - Carnage; 1 Fruit of Nature; 9 Melted Copper Shard; 3 Wolf Blood; 1 Gemstones
Magic Crystal of Infinity - Carnage|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Crimson Flame - Carnage; 1 Fruit of Nature; 8 Melted Tin Shard; 3 Bear Blood; 1 Gemstones
Magic Crystal of Infinity - Carnage|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Crimson Flame - Carnage; 1 Fruit of Nature; 10 Melted Zinc Shard; 5 Lizard Blood; 1 Gemstones
Magic Crystal of Infinity - Descent|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Nature - Descent; 1 Fruit of Nature; 1 Ruby; 3 Wild Grass; 1 Gemstones
Magic Crystal of Infinity - Endurance|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Nature - Endurance; 1 Fruit of Nature; 2 Topaz; 4 Dry Mane Grass; 1 Gemstones
Magic Crystal of Infinity - Experience|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Enchantment - Experience; 1 Fruit of Nature; 2 Polished Opal; 2 Everlasting Herb; 1 Gemstones
Magic Crystal of Infinity - Heal|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Abundance - Healing; 1 Fruit of Nature; 2 Green Crystal; 3 Fir Sap; 1 Gemstones
Magic Crystal of Infinity - Intimidation|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Enchantment - Intimidation; 1 Fruit of Nature; 3 Red Crystal; 2 Arrow Mushroom; 1 Gemstones
Magic Crystal of Infinity - Memory|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Enchantment - Memory; 1 Fruit of Nature; 2 Mud Crystal; 3 Fortune Teller Mushroom; 1 Gemstones
Magic Crystal of Infinity - Patience|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Abundance - Patience; 1 Fruit of Nature; 2 Red Crystal; 4 Birch Sap; 1 Gemstones
Magic Crystal of Infinity - Power|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Crimson Flame - Power; 1 Fruit of Nature; 7 Melted Lead Shard; 4 Pig Blood; 1 Gemstones
Magic Crystal of Infinity - Precision|Magic Crystal|Apprentice 1|800|1 Gemstones; 1 Fruit of Nature; 8 Melted Iron Shard; 5 Fox Blood; 1 Gemstones
Magic Crystal of Infinity - Precision|Magic Crystal|Apprentice 1|800|1 Magic Crystal of the Sun - Precision; 1 Fruit of Nature; 1 Emerald; 3 Silk Honey Grass; 1 Gemstones
Magic Crystal of Infinity - Resonance|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Abundance - Resonance; 1 Fruit of Nature; 2 Melted Silver Shard; 3 Pine Sap; 1 Gemstones
Magic Crystal of Infinity - Strength|Magic Crystal|Apprentice 1|800|1 Magic Crystal of the Sun - Boulder; 1 Fruit of Nature; 3 Maple Sap; 1 Diamond; 1 Gemstones
Magic Crystal of Infinity - Sturdiness|Magic Crystal|Apprentice 1|800|1 Magic Crystal of the Sun - Sturdiness; 1 Fruit of Nature; 1 Diamond; 3 Pig Blood; 1 Gemstones
Magic Crystal of Infinity - Swiftness|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Nature - Swiftness; 1 Fruit of Nature; 2 Ruby; 5 Sunrise Herb; 1 Gemstones
Magic Crystal of Infinity - Valor|Magic Crystal|Apprentice 1|800|1 Magic Crystal of the Sun - Valor; 1 Fruit of Nature; 3 Translucent Crystal; 5 Wolf Blood; 1 Gemstones
Magic Crystal of Infinity - Vigor|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Abundance - Vigor; 1 Fruit of Nature; 2 Mud Crystal; 4 Maple Sap; 1 Gemstones
Magic Crystal of Infinity - Vision|Magic Crystal|Apprentice 1|800|1 Magic Crystal of Enchantment - Vision; 1 Fruit of Nature; 2 Green Crystal; 3 Dwarf Mushroom; 1 Gemstones
Magic Crystal of Infinity - Skill|Magic Crystal|Beginner 1||1 Magic Crystal of Crimson Flame - Power; 2 Fruit of Nature; 2 Ruby; 6 Everlasting Herb; 1 Stone of Malice
Elixir of Fury|Elixir|Skilled 1|460|4 Dwarf Mushroom; 1 Ash Sap; 4 Bear Blood; 3 Purified Water
Broken Alchemy Stone Shard|Alchemy Stone|Skilled 1||10 Shining Powder; 3 Sinner's Blood; 5 Powder of Time; 10 Pure Powder Reagent; 10 Clear Liquid Reagent
Elixir of Armor|Elixir|Skilled 1||3 Oil of Fortitude; 3 Refined Delotia Reagent; 5 Thornwood Sap; 1 Thick Turo Blood
Elixir of Labor|Elixir|Skilled 1||2 Sinner's Blood; 2 Refined Delotia Reagent; 2 Powder of Time; 4 Thornwood Sap
Elixir of Mastery|Elixir|Skilled 1||2 Oil of Tranquility; 3 Refined Delotia Reagent; 5 Thornwood Sap; 5 Everlasting Herb; 2 Trace of Nature
Oil of Enchantment|Oil|Skilled 1||1 Fruit of Nature; 1 Refined Delotia Reagent; 2 Purified Water; 2 Everlasting Herb; 2 Thick Turo Blood
Perfume of Charm|Perfume|Skilled 1||2 Oil of Enchantment; 3 Shining Powder; 5 Everlasting Herb; 1 Delotia Essence; 3 Purified Water
Refined Delotia Reagent|Reagent|Skilled 1||3 Delotia Powder; 1 Clear Liquid Reagent; 1 Pure Powder Reagent
Elixir of Death|Elixir|Skilled 1|920|1 Oil of Tranquility; 6 Clear Liquid Reagent; 2 Ancient Mushroom; 7 Ash Sap; 2 Trace of Nature
Fisher's Elixir|Elixir|Skilled 1|920|1 Wise Man's Blood; 6 Sunrise Herb; 3 Fir Sap; 2 Powder of Flame
Griffon's Elixir|Elixir|Skilled 1|920|1 Griffon Claw; 6 Cedar Sap; 3 Trace of Nature; 3 Purified Water; 2 Sinner's Blood
Magic Crystal of Infinity - Absorption|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 7 Melted Lead Shard; 2 Wise Man's Blood
Magic Crystal of Infinity - Air Attack|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 2 Melted Platinum Shard; 2 Wise Man's Blood
Magic Crystal of Infinity - Back Attack|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 3 Melted Silver Shard; 2 Sinner's Blood
Magic Crystal of Infinity - Counter Attack|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 6 Melted Zinc Shard; 2 Tyrant's Blood
Magic Crystal of Infinity - Critical Hit|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 2 Polished Opal; 2 Legendary Beast's Blood
Magic Crystal of Infinity - Down Attack|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 2 Melted Gold Shard; 2 Tyrant's Blood
Magic Crystal of Infinity - Durability|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 8 Melted Iron Shard; 2 Clown's Blood
Magic Crystal of Infinity - Energy|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 4 Ruby; 2 Tyrant's Blood
Magic Crystal of Infinity - Magic Attack|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 3 Diamond; 2 Sinner's Blood
Magic Crystal of Infinity - Magic Defense|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 2 Melted Silver Shard; 2 Sinner's Blood
Magic Crystal of Infinity - Melee Attack|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 3 Topaz; 2 Wise Man's Blood
Magic Crystal of Infinity - Melee Defense|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 2 Red Crystal; 2 Wise Man's Blood
Magic Crystal of Infinity - MP Recovery|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 9 Melted Copper Shard; 2 Legendary Beast's Blood
Magic Crystal of Infinity - Ranged Attack|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 3 Emerald; 2 Legendary Beast's Blood
Magic Crystal of Infinity - Ranged Defense|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 2 Green Crystal; 2 Legendary Beast's Blood
Magic Crystal of Infinity - Siege|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 3 Translucent Crystal; 2 Clown's Blood
Magic Crystal of Infinity - Special Evasion|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 2 Mud Crystal; 2 Clown's Blood
Magic Crystal of Infinity - Speed Attack|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 8 Melted Tin Shard; 2 Sinner's Blood
Magic Crystal of Infinity - Submergence|Magic Crystal|Skilled 1|1400|2 Gemstones; 2 Essence of Nature; 5 Sapphire; 3 Clown's Blood
Oil of Corruption|Oil|Skilled 1|1400|1 Sinner's Blood; 1 Spirit's Leaf; 1 Fruit of Nature; 1 Powder of Darkness
Oil of Fortitude|Oil|Skilled 1|1400|1 Clown's Blood; 1 Monk's Branch; 1 Fruit of Nature; 1 Powder of Flame
Oil of Regeneration|Oil|Skilled 1|1400|1 Legendary Beast's Blood; 1 Red Tree Lump; 1 Fruit of Nature; 1 Powder of Rifts
Oil of Regeneration|Oil|Skilled 1||1 Legendary Beast's Blood; 1 Fruit of Nature; 1 Powder of Rifts; 1 Everlasting Herb
Oil of Storms|Oil|Skilled 1|1400|1 Tyrant's Blood; 1 Old Tree Bark; 1 Fruit of Nature; 1 Powder of Time
Oil of the Abyss|Oil|Skilled 1|1400|1 Tyrant's Blood; 1 Deep Sea Fruit; 2 Powder of Time; 2 Bloody Tree Knot
Oil of Tranquility|Oil|Skilled 1|1400|1 Wise Man's Blood; 1 Bloody Tree Knot; 1 Fruit of Nature; 1 Powder of Earth
Whale Tendon Elixir|Elixir|Skilled 1|1400|1 Blue Whale Tendon; 1 Clown's Blood; 12 Ash Sap; 5 Purified Water; 2 Clear Liquid Reagent
Elixir of Assassination|Elixir|Skilled 1|1610|1 Oil of Regeneration; 5 Pure Powder Reagent; 4 Amanita Mushroom; 2 Red Tree Lump; 2 Trace of Nature
Elixir of Carnage|Elixir|Skilled 1|1610|1 Oil of Corruption; 7 Pure Powder Reagent; 2 Tiger Mushroom; 2 Spirit's Leaf; 3 Trace of Nature
Elixir of Detection|Elixir|Skilled 1|1610|1 Oil of Storms; 6 Pure Powder Reagent; 3 Truffle Mushroom; 2 Old Tree Bark; 3 Trace of Nature
Elixir of Draining|Elixir|Skilled 1|1610|1 Oil of Fortitude; 4 Clear Liquid Reagent; 3 Hump Mushroom; 4 Birch Sap; 2 Trace of Nature
Elixir of Frenzy|Elixir|Skilled 1|1610|1 Oil of Regeneration; 5 Clear Liquid Reagent; 5 Cedar Sap; 3 Trace of Nature; 2 Ghost Mushroom
Elixir of Perforation|Elixir|Skilled 1|1610|1 Oil of Corruption; 4 Clear Liquid Reagent; 5 Bluffer Mushroom; 5 Pine Sap; 2 Trace of Nature
Elixir of Sky|Elixir|Skilled 1|1610|1 Oil of Tranquility; 6 Pure Powder Reagent; 1 Emperor Mushroom; 2 Bloody Tree Knot; 4 Trace of Nature
Golden Hand Elixir|Elixir|Skilled 1|1610|1 Oil of Storms; 4 Clear Liquid Reagent; 4 Fog Mushroom; 3 Trace of Nature; 6 Fir Sap
Grim Reaper's Elixir|Elixir|Skilled 1|1610|1 Oil of Fortitude; 4 Pure Powder Reagent; 2 Sky Mushroom; 2 Monk's Branch; 4 Trace of Nature
Perfume of Deep Sea|Perfume|Skilled 1|2000|1 Oil of the Abyss; 2 Coral Crystal; 5 Clear Liquid Reagent; 5 Arrow Mushroom; 5 White Cedar Sap
Perfume of Khalk|Perfume|Skilled 1|2000|1 Fugitive Khalk's Skin; 10 White Cedar Sap; 5 Trace of Nature; 4 Purified Water; 2 Oil of Corruption
Perfume of Courage|Perfume|Skilled 1|2000|1 Great Ocean Oil; 3 Trace of Nature; 6 Bloody Tree Knot; 4 Purified Water; 2 Clear Liquid Reagent
Perfume of Swiftness|Perfume|Skilled 1|2000|1 Great Ocean Oil; 4 Powder of Time; 6 Everlasting Herb; 4 Purified Water; 2 Clear Liquid Reagent
Elixir of Edania|Elixir|Skilled 1||2 Sinner's Blood; 4 Trace of Nature; 5 Old Tree Bark; 5 Clear Liquid Reagent; 6 Caphras Tree Sap
Perfume of Envy|Perfume|Skilled 1||5 Trace of Nature; 5 Red Tree Lump; 5 Clear Liquid Reagent; 6 Oil of Corruption; 30 Rusalka's Coral
Perfume of Tenacity|Perfume|Skilled 1||5 Trace of Nature; 5 Spirit's Leaf; 5 Pure Powder Reagent; 6 Oil of Regeneration; 30 Rusalka's Coral
Perfume of Insight|Perfume|Skilled 1||1 Essence of Insight; 3 Trace of Nature; 3 Monk's Branch; 3 Purified Water; 5 Powder of Rifts
Elixir of Brawn|Elixir|Skilled 1||1 Oil of Fortitude; 2 Trace of Nature; 3 Dictyophora; 5 Pure Powder Reagent; 7 Powder of Earth
Elixir of Persistence|Elixir|Skilled 1||1 Oil of Tranquility; 2 Trace of Nature; 3 Red-spotted Amanita; 5 Clear Liquid Reagent; 7 Powder of Time
Elixir of Destruction|Elixir|Skilled 1||1 Oil of Storms; 3 Trace of Nature; 5 Clear Liquid Reagent; 5 Powder of Flame; 7 Snowfield Cedar Sap
Marking Reagent|Reagent|Skilled 5|1100|1 Sinner's Blood; 1 Magic Crystal of Enchantment - Vision; 1 Herbal Gunpowder; 1 Sticky Liquid; 5 Black Stone Powder
Elixir of Skill|Elixir|Professional 1||2 Wise Man's Blood; 5 Delotia; 2 Powder of Time; 5 Thornwood Sap; 2 Trace of Nature
Corrupt Oil of Immortality|Oil|Professional 6||1 Turo Heart; 1 Remnants of Burnt Spirits; 20 Oil of Regeneration; 20 Oil of Fortitude; 20 Oil of Corruption
Herbal Gunpowder|Reagent|Professional 10|700|1 Insectivore Plant Powder; 1 Powder of Darkness
Herbal Poison|Reagent|Professional 10|700|1 Insectivore Plant Sap; 5 Amanita Mushroom
Spirit Perfume Elixir|Elixir|Guru 1|2000|1 Dead Tree Essence; 1 Fruit of Nature; 10 Loopy Tree Sap; 10 Powder of Darkness; 2 Violet Flower
Purified Lightstone of Flora|Lightstone|Guru 1||1 Imperfect Lightstone of Flora; 10 Black Gem Fragment; 10 Black Stone; 50 Powder of Time; 50 Pure Powder Reagent
Purified Lightstone of Wind|Lightstone|Guru 1||1 Imperfect Lightstone of Wind; 10 Black Gem Fragment; 10 Black Stone; 50 Powder of Rifts; 50 Clear Liquid Reagent
Purified Lightstone of Earth|Lightstone|Guru 1||1 Imperfect Lightstone of Earth; 10 Black Gem Fragment; 10 Black Stone; 50 Powder of Earth; 50 Pure Powder Reagent
Purified Lightstone of Fire|Lightstone|Guru 1||1 Imperfect Lightstone of Fire; 10 Black Gem Fragment; 10 Black Stone (Armor); 50 Powder of Flame; 50 Clear Liquid Reagent
`;
/* Processing recipes (Simple Alchemy, Filtering) — from BDOCodex item pages */
const EXTRA=`
Prime Perfume of Courage|Perfume|Simple Alchemy||1 Perfume of Courage; 1 Vitality Tonic
Immortal: Perfume of Courage|Perfume|Simple Alchemy||6 Corrupt Oil of Immortality; 1 Perfume of Courage
Purified Water|Water|Filtering||1 Bottle of River Water
Strong Elixir of Edania|Elixir|Simple Alchemy||3 Elixir of Edania; 1 Blue Reagent
Strong Elixir of Edania|Elixir|Simple Alchemy (mass)||30 Elixir of Edania; 10 Blue Reagent; 1 Ibellab's Essence|10
[Party] Harmony Draught - Edania|Draught|Simple Alchemy||1 Harmony Draught; 3 Elixir of Edania; 3 Elixir of Will; 1 Spellbound Catalyst
[Party] Harmony Draught - Edania|Draught|Simple Alchemy||1 Harmony Draught; 1 Strong Elixir of Edania; 1 Elixir of Remarkable Will; 1 Spellbound Catalyst
[Party] Harmony Draught - Edania|Draught|Simple Alchemy (mass)||10 Harmony Draught; 30 Elixir of Edania; 30 Elixir of Will; 10 Spellbound Catalyst; 1 Ibellab's Essence|10
[Party] Immortal: Harmony Draught - Edania|Draught|Simple Alchemy||1 [Party] Harmony Draught - Edania; 6 Corrupt Oil of Immortality
[Party] Harmony Draught - Human|Draught|Simple Alchemy||1 Harmony Draught; 3 Elixir of Human Hunt; 3 Elixir of Will; 1 Spellbound Catalyst
[Party] Harmony Draught - Demihuman|Draught|Simple Alchemy||1 Harmony Draught; 3 Elixir of Demihuman Hunt; 3 Elixir of Will; 1 Spellbound Catalyst
[Party] Harmony Draught - Kamasylvia|Draught|Simple Alchemy||1 Harmony Draught; 3 Griffon's Elixir; 3 Elixir of Will; 1 Spellbound Catalyst
Harmony Draught|Draught|Simple Alchemy||10 Fury Draught; 10 Adaptation Draught; 10 Potential Draught; 10 Corruption Draught; 10 Berserk Draught|10
Fury Draught|Draught|Simple Alchemy||30 Elixir of Fury; 30 Elixir of Frenzy; 30 Elixir of Concentration; 30 Elixir of Destruction; 10 Spellbound Catalyst|10
Adaptation Draught|Draught|Simple Alchemy||30 Defense Elixir; 30 Helix Elixir; 30 Elixir of Life; 30 Elixir of Endurance; 10 Spellbound Catalyst|10
Potential Draught|Draught|Simple Alchemy||30 Elixir of Wind; 30 Elixir of Spells; 30 Elixir of Shock; 30 Elixir of Swiftness; 10 Spellbound Catalyst|10
Corruption Draught|Draught|Simple Alchemy||30 Elixir of Perforation; 30 Elixir of Death; 30 Elixir of Draining; 30 Grim Reaper's Elixir; 10 Spellbound Catalyst|10
Berserk Draught|Draught|Simple Alchemy||30 Elixir of Assassination; 30 Elixir of Detection; 30 Elixir of Carnage; 30 Elixir of Sky; 10 Spellbound Catalyst|10
Perfume of Envy|Perfume|Simple Alchemy||1 Perfume of Courage/Immortal: Perfume of Courage; 3 Shining Powder; 10 Caphras Essence
Perfume of Envy|Perfume|Simple Alchemy (mass)||10 Perfume of Courage; 30 Shining Powder; 100 Caphras Essence; 1 Ibellab's Essence|10
Perfume of Tenacity|Perfume|Simple Alchemy||1 Perfume of Deep Sea/Immortal: Perfume of Deep Sea; 3 Shining Powder; 10 Caphras Essence
Perfume of Tenacity|Perfume|Simple Alchemy (mass)||10 Perfume of Deep Sea; 30 Shining Powder; 100 Caphras Essence; 1 Ibellab's Essence|10
Immortal: Perfume of Envy|Perfume|Simple Alchemy||6 Corrupt Oil of Immortality; 1 Perfume of Envy
Immortal: Perfume of Envy|Perfume|Simple Alchemy||1 Immortal: Perfume of Courage; 3 Shining Powder; 10 Caphras Essence
Immortal: Perfume of Tenacity|Perfume|Simple Alchemy||6 Corrupt Oil of Immortality; 1 Perfume of Tenacity
Immortal: Perfume of Tenacity|Perfume|Simple Alchemy||1 Immortal: Perfume of Deep Sea; 3 Shining Powder; 10 Caphras Essence
Immortal: Perfume of Tenacity|Perfume|Simple Alchemy (mass)||10 Immortal: Perfume of Deep Sea; 30 Shining Powder; 100 Caphras Essence; 1 Ibellab's Essence|10
Immortal: Perfume of Khalk|Perfume|Simple Alchemy||6 Corrupt Oil of Immortality; 1 Perfume of Khalk
Essence of Verdure|Essence|Simple Alchemy||100 Rusalka's Coral; 100 Sharp Black Crystal Shard; 100 Magical Shard; 200 Magical Lightstone Crystal
Crystal of Breathing Verdure|Edania Crystal|Simple Alchemy||1 Life Crystal; 1 Vital Crystal; 1 Essence of Verdure
WON Crystal of Dusky Ruin|Edania Crystal|Simple Alchemy||100 WON Crystal of Ruin; 100 Magical Shard
BON Crystal of Dusky Ruin|Edania Crystal|Simple Alchemy||100 BON Crystal of Ruin; 100 Magical Shard
JIN Crystal of Dusky Ruin|Edania Crystal|Simple Alchemy||100 JIN Crystal of Ruin; 100 Magical Shard
WON Wandering Origin Crystal|Edania Crystal|Simple Alchemy||100 WON Origin Shard; 100 Caphras Stone; 100 Magical Shard
BON Wandering Origin Crystal|Edania Crystal|Simple Alchemy||100 BON Origin Shard; 100 Caphras Stone; 100 Magical Shard
JIN Wandering Origin Crystal|Edania Crystal|Simple Alchemy||100 JIN Origin Shard; 100 Caphras Stone; 100 Magical Shard
HAN Wandering Origin Crystal|Edania Crystal|Simple Alchemy||100 HAN Origin Shard; 100 Caphras Stone; 100 Magical Shard
Immortal: Perfume of Courage|Perfume|Simple Alchemy (mass)||60 Corrupt Oil of Immortality; 10 Perfume of Courage; 1 Ibellab's Essence|10
Brimming Essence of Aether|Alchemy Stone|Simple Alchemy||1 Faint Essence of Aether; 20 Sharp Black Crystal Shard
Brimming Essence of Aether|Alchemy Stone|Simple Alchemy||1 Faint Essence of Aether; 2 Oquilla Piece of the Old Moon
`;
/* Extra info: effects, byproducts, aliases, how to obtain (s:"v" = checked on BDOCodex/official wiki) */
const INFO={
"Perfume of Courage":{fx:"All AP +20, Max HP +200, Attack/Casting/Movement Speed +5 — 20 min",by:["Shining Powder"]},
"Prime Perfume of Courage":{fx:"All AP +20, Max HP +300, Attack/Casting/Movement Speed +5 — 20 min"},
"Immortal: Perfume of Courage":{fx:"Perfume of Courage effects that persist even if you die"},
"Whale Tendon Elixir":{fx:"All Damage Reduction +100"},
"Elixir of Edania":{ed:1,fx:"Extra AP Against Edanian Monsters +12 — 10 min — up to 5 party members",note:"Chance of Strong Elixir of Edania as byproduct at Alchemy Artisan 1+",by:["Strong Elixir of Edania"]},
"Strong Elixir of Edania":{ed:1,fx:"Extra AP Against Edanian Monsters +17 — 15 min — up to 5 party members"},
"[Party] Harmony Draught - Edania":{ed:1,note:"Higher-grade elixirs can replace the normal ones at 1:3 (e.g. 1 Strong Elixir of Edania = 3 Elixir of Edania)"},
"[Party] Immortal: Harmony Draught - Edania":{ed:1,fx:"Effects persist even if you die"},
"Perfume of Envy":{ed:1,fx:"All AP +25, Max HP +500, Attack/Casting/Movement Speed +5 — 20 min",a:["Envy"]},
"Perfume of Tenacity":{ed:1,a:["Tenacity"]},
"Immortal: Perfume of Envy":{ed:1},"Immortal: Perfume of Tenacity":{ed:1},
"Perfume of Deep Sea":{a:["Elixir of Deep Sea"]},
"Perfume of Khalk":{a:["Khalk's Elixir"]},
"Essence of Verdure":{ed:1},
"Crystal of Breathing Verdure":{ed:1,fx:"Life EXP +7%, Life Skill Mastery +15"},
"WON Crystal of Dusky Ruin":{ed:1,fx:"Extra AP Against Edanian Monsters +15, Monster Damage Reduction +5"},
"BON Crystal of Dusky Ruin":{ed:1,fx:"Extra AP Against Edanian Monsters +30, Monster Damage Reduction +10"},
"JIN Crystal of Dusky Ruin":{ed:1,fx:"Extra AP Against Edanian Monsters +45, Monster Damage Reduction +15"},
"WON Wandering Origin Crystal":{ed:1,fx:"Extra AP Against Edanian Monsters +90, Monster Damage Reduction +20"},
"BON Wandering Origin Crystal":{ed:1,fx:"Extra AP Against Edanian Monsters +120, Monster Damage Reduction +20"},
"JIN Wandering Origin Crystal":{ed:1,fx:"Extra AP Against Edanian Monsters +150, Monster Damage Reduction +20"},
"HAN Wandering Origin Crystal":{ed:1,fx:"Extra AP Against Edanian Monsters +180, Monster Damage Reduction +20"},
"Caphras Tree Sap":{ed:1,s:"v",ob:["Fluid Collecting (Caphras Tree)","Lumbering worker nodes"]},
"Caphras Essence":{ed:1,s:"v",ob:["Caphras Tree Lumbering or Fluid Collecting"]},
"Rusalka's Coral":{ed:1,s:"v",ob:["Gathering after defeating Coral Stoneback Crabs in Edania"]},
"WON Crystal of Ruin":{ed:1,s:"v",ob:["Defeat monsters in Edania"]},"BON Crystal of Ruin":{ed:1,s:"v",ob:["Defeat monsters in Edania"]},"JIN Crystal of Ruin":{ed:1,s:"v",ob:["Defeat monsters in Edania"]},
"WON Origin Shard":{ed:1,s:"v",ob:["Defeat monsters in Edania"]},"BON Origin Shard":{ed:1,s:"v",ob:["Defeat monsters in Edania"]},"JIN Origin Shard":{ed:1,s:"v",ob:["Defeat monsters in Edania"]},"HAN Origin Shard":{ed:1,s:"v",ob:["Defeat monsters in Edania"]},
"Spellbound Catalyst":{s:"v",ob:["Old Moon Manager shop"]},
"Fugitive Khalk's Skin":{s:"v",ob:["Hunting & Butchering Fugitive Khalk"]},
"Whale Tendon Potion":{fx:"Recovers 1,200 HP and 300 MP/WP/SP"},
"Oil of Tranquility":{by:["Shining Powder"]},
"Oil of Regeneration":{by:["Shining Powder"]},
"Great Ocean Oil":{a:["Blue Whale Oil"],s:"v",note:"Renamed from Blue Whale Oil on Sep 3, 2026",ob:["Blue Whale drops raised to 10–12 per kill (Oct 22, 2026)","Hunting & Butchering a Blue Whale (party required)","Sea monsters of the Great Ocean, or Khan during Guild Boss Subjugation","World Boss Vell reward bundle"]},
"Trace of Nature":{s:"v",a:["Trace of Savagery","Trace of Forest","Trace of Hunting"],ob:["Since Apr 2024 all 13 Trace types were merged into Trace of Nature","Heating certain items / equipment","Daily family quest [Alchemy] Trace of Nature: 10 Brand Tokens → 1 Trace of Nature","Central Market"]},
"Bloody Tree Knot":{s:"v",ob:["Lumbering (rarely from trees)","Lumbering worker nodes: Treant Forest, Elric Shrine, Stonetail Wasteland"]},
"Purified Water":{a:["Distilled Water"],s:"v",ob:["Distilled Water counts as the same ingredient","Filtering needs wind — move if it doesn't work"]},
"Bottle of River Water":{ob:["Use an Empty Bottle next to a river"]},
"Weeds":{s:"v",ob:["Gathering Wild Herbs without a Hoe","Substitutes Wild Grass in Clear Liquid Reagent"]},
"Shining Powder":{s:"v",ob:["Random byproduct of many Alchemy recipes (e.g. Perfume of Courage, Oils)"]},
"Vitality Tonic":{s:"v",ob:["Exchange 3x Resplendent Medal of Honor in Manage Currency"]},
"Fruit of Nature":{s:"v",a:["Fruit of Abundance","Fruit of Crimson Flame","Fruit of Destruction","Fruit of Enchantment","Fruit of Magic Power","Fruit of Perfection","Fruit of the Sun"],ob:["Farming (low chance at harvest)","Since Apr 2024 all 9 Fruit types were merged into Fruit of Nature"]},
"Essence of Nature":{a:["Essence of Abundance"],note:"Since Apr 2024 all 8 Essence types were merged into Essence of Nature"},
"Immortal: Perfume of Courage":{fx:"Perfume of Courage effects that persist even if you die"},
"Brimming Essence of Aether":{s:"v",fx:"Alchemy Stone growth / combination material (Jan 2026 revamp)",note:"Mass craft: 10x materials + 1 Black Stone Powder"},
"Faint Essence of Aether":{s:"v",ob:["See the item description in-game for sources (added in the Jan 2026 Alchemy Stone revamp)"]},
"Blue Whale Tendon":{s:"v",ob:["Hunting whales, then Butchering the corpse"]},
"Dead Tree Essence":{s:"v",ob:["Lumbering (rarely from Dry Moss Tree)","Fluid Collecting (rarely from Loopy Tree or Moss Tree)"]},
"Salt":{ob:["Sold by cooking ingredient vendors / general stores"]},
"Kzarka's Latent Aura":{ob:["Can be replaced by another boss's Latent Aura (Offin, Kutum, Nouver, Karanda)"]},
"Gemstones":{ob:["Any gemstone of the socket type shown in the in-game Alchemy window"]}
};
