import json
import os
import sqlite3
from datetime import datetime, timezone

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
UPLOADS_DIR = os.path.join(BASE_DIR, "uploads")
DB_PATH = os.environ.get("DB_PATH", os.path.join(DATA_DIR, "birthday.db"))

DEFAULT_22_WISHES = [
    {"num": "01", "title": "CHOOSE YOURSELF TOO.", "body": "I wish you learn to choose yourself sometimes. You deserve the same love, care and priority that you give to everyone else."},
    {"num": "02", "title": "NEVER SKIP YOUR MEALS.", "body": "I wish you eat on time, never ignore your hunger and take proper care of your health. No being busy enough to forget food!"},
    {"num": "03", "title": "PUT YOURSELF FIRST SOMETIMES.", "body": "I hope you understand that putting yourself first doesn't make you selfish. You matter too."},
    {"num": "04", "title": "GENUINE PEOPLE ONLY.", "body": "I wish you meet people who value your trust and never take advantage of your innocent heart."},
    {"num": "05", "title": "A LITTLE MORE SELF-LOVE.", "body": "I wish you start seeing yourself the way the people who genuinely care about you see you."},
    {"num": "06", "title": "YOUR DREAMS COME TRUE.", "body": "I wish every late-night study session, every effort and every little sacrifice takes you closer to your dreams."},
    {"num": "07", "title": "FINANCIAL HAPPINESS.", "body": "I wish you earn enough to fulfil your dreams, enjoy your favourite things and spend on yourself without feeling guilty."},
    {"num": "08", "title": "DON'T TRUST EVERYONE TOO QUICKLY.", "body": "I hope you learn that not everyone deserves immediate access to your heart. Trust is precious, so give it wisely."},
    {"num": "09", "title": "NEVER LOSE YOUR KINDNESS.", "body": "I wish you never lose the beautiful kindness you carry, even when the world doesn't always treat you kindly."},
    {"num": "10", "title": "MORE CONFIDENCE.", "body": "I wish you become confident enough to express yourself, speak your mind and stand up for what you deserve."},
    {"num": "11", "title": "THE RIGHT PEOPLE.", "body": "I wish you find people who understand your silence, respect your space and never make you feel alone."},
    {"num": "12", "title": "TAKE A BREAK.", "body": "I wish you understand that resting is also productive. You don't have to be doing something every minute."},
    {"num": "13", "title": "LITTLE TREATS FOR YOURSELF.", "body": "I wish you buy yourself your favourite food, clothes or anything you like without thinking twice about spending on yourself."},
    {"num": "14", "title": "ACADEMIC SUCCESS.", "body": "I wish you achieve everything you've been working towards in your student life and make yourself proud."},
    {"num": "15", "title": "LESS OVERTHINKING.", "body": "I wish your mind finds peace, your worries become lighter and you stop stressing over things beyond your control."},
    {"num": "16", "title": "NEVER FEEL GUILTY FOR SAYING NO.", "body": "I wish you learn that saying no sometimes is okay. You cannot make everyone happy at the cost of your own happiness."},
    {"num": "17", "title": "BEAUTIFUL UNEXPECTED MOMENTS.", "body": "I wish this year surprises you with little moments that make you genuinely happy."},
    {"num": "18", "title": "SOMEONE WHO CHECKS ON YOU TOO.", "body": "I wish you always have people who ask whether you've eaten, whether you're okay and whether you're taking care of yourself."},
    {"num": "19", "title": "KEEP GROWING.", "body": "I wish you become a better, stronger and happier version of yourself without comparing your journey with anyone else's."},
    {"num": "20", "title": "DON'T GIVE UP ON YOURSELF.", "body": "I wish you remember your worth even on the days when nothing seems to go right."},
    {"num": "21", "title": "HAPPINESS WITHOUT A REASON.", "body": "I wish you laugh more, worry less, enjoy little things and have days when you're happy for absolutely no reason."},
    {"num": "22", "title": "A PROMISE TO YOURSELF.", "body": "And finally, I wish you promise yourself one thing: Never forget yourself while trying to make everyone else happy. You deserve all the beautiful things you wish for others too."}
]

DEFAULT_CONTENT = {
    "settings": {
        "friend_name": "Nannu",
        "my_name": "[MY_NAME]",
        "birthday_date": "2026-12-25",
        "birthday_time": "00:00:00",
        "birthday_timezone": "Asia/Kolkata",
        "bg_music_url": "/places/bg-music.mp3",
        "bg_music_title": "24 Love BGM",
        "theme_accent": "vintage-blue"
    },
    "lock_screen": {
        "heading": "Something Magical Awaits You...",
        "subheading": "Your birthday surprise is not ready to be opened just yet.",
        "additional_message": "Come back when the clock strikes 12. 💙",
        "christmas_message": "Counting down every second until midnight so you can finally open what I made for you. 💙",
        "spl_heading": "A Little Secret Awaits...",
        "spl_text": "Enter the secret SPL code to unlock your surprise.",
        "spl_placeholder": "Enter your secret code...",
        "spl_button": "UNLOCK SURPRISE"
    },
    "baby_memes": {
        "first_image": "/memes/meme1.jpg",
        "first_heading": "Heyyy Birthday Boy! 👀",
        "first_text": "I have made something special for you...",
        "first_question": "Do you wanna see it?",
        "yes_label": "YES 💙",
        "no_label": "NO 😏",
        "no_image": "/memes/meme2.jpg",
        "no_heading": "EXCUSE ME??? 😭",
        "no_text": "After all this hard work, you're saying NO?",
        "try_again_label": "TRY AGAIN",
        "yes_image": "/memes/meme3.jpg",
        "yes_heading": "WAITTT... YOU SAID YES?? 🥹",
        "yes_text": "Are you REALLY excited?",
        "yes_btn1": "YES 💙",
        "yes_btn2": "YES, OBVIOUSLY 😂",
        "final_image": "/memes/meme4.jpg",
        "final_heading": "GOOD BOYYYY! 😂",
        "final_text": "Okay, now your surprise begins!",
        "enter_button": "ENTER YOUR SURPRISE"
    },
    "welcome": {
        "photo_url": "/places/welcome.jpg",
        "photo_caption": "",
        "heading": "Happy Birthday Nannu 💙",
        "message": "",
        "button_label": "THERE'S MORE WAITING FOR YOU..."
    },
    "dashboard": {
        "heading": "21 LITTLE SURPRISES FOR YOU",
        "subheading": "Because one birthday wish was never going to be enough."
    },
    "celebration": {
        "heading": "YOU OPENED ALL 21 SURPRISES! 🥹💙",
        "message": (
            "And that was my little way of making your 22nd birthday a little more special.\n\n"
            "I hope you keep choosing yourself, chasing your dreams, taking care of your health, "
            "and finding happiness in the smallest moments.\n\n"
            "Here's to 22, and to all the beautiful things waiting for you."
        ),
        "final_heading": "HAPPY 22ND BIRTHDAY ONCE AGAIN! 💙",
        "button_label": "REVISIT YOUR MEMORIES"
    },
    "surprises": {
        "1": {
            "id": 1, "label": "A Birthday Wish", "title": "A Little Wish for You 💙",
            "photo_url": "/places/surprise1.jpg", "stamp_text": "25 DEC • 22",
            "body": "Happy Birthday Green Forestuuu! 🫂❤️\nFirst of all, a very big hug to youuu! 🫂❤️\nI don't know how to put everything into words, but I'm genuinely happy that you came into my life. From our random conversations to silly talks, teasing, sharing little things and all those unexpected moments, everything has become special in its own way.\nI wish you all the happiness in this world. Nee life lo enni problems vachina, vatini face chese strength neeku undali. Nee dreams anni nijam avvali, nuvvu anukunnavi anni achieve cheyyali. And most importantly, eppudu nee smile ni lose avvaku.\nHappy Birthday once again, bangaram! 🤍"
        },
        "2": {
            "id": 2, "label": "A Cake Just for You", "title": "Make a Wish & Blow Out the 22 Candles 💙",
            "final_message": "22 candles, one beautiful year ahead. May all your wishes come true! 💙"
        },
        "3": {
            "id": 3,
            "label": "A Letter From My Heart",
            "title": "A Letter From My Heart, To My Green Planet 🌍💚",
            "envelope_label": "For My Green Forest — Open With Care 💚",
            "body": "Hey, my green forest 🥹❤️\n\nI honestly don't know where to begin because there are so many things I want to tell you, and I don't think even a thousand words would be enough to explain what you mean to me. Sometimes I sit and think about how everything started. Just one simple \"Hi\" on Snapchat in July 2026, followed by a random conversation between two people who barely knew each other. Who knew that one little conversation would slowly turn into something so special? From strangers to random conversation partners, from sharing silly things to becoming best friends, I never expected you to become such an important part of my everyday life. It's funny how someone we didn't even know a few months ago can become someone we genuinely look forward to talking to every single day.\n\nThere are so many things I admire about you, and I don't know whether you notice them yourself. I know you've faced so many difficulties in your personal life, and maybe there are struggles you don't even talk about. But even after going through your own problems, you are always there for your friends. You listen to them, support them and try to make things better for the people you care about. Sometimes I wonder who takes care of you when you're the one who isn't okay. Who asks you whether you're really happy? Who listens when you have a bad day? Bangaram, please don't hurt yourself trying to make everyone around you happy. You don't always have to be strong, you don't always have to adjust, and you don't always have to keep your feelings aside for others. You're sensitive too, and that's okay. Your feelings deserve the same importance as everyone else's. I hope you never forget that you deserve the care and kindness you give to other people.\n\nAnd there's something about the freedom you give me that hits differently. I genuinely don't know how to explain it. With you, I don't feel like I have to think twice before speaking. I can be childish, silly, emotional, annoying, talk nonsense and share even the smallest details of my day. I don't feel like I have to pretend to be someone else. You give me space to be myself, and that means more to me than you probably realise. That's why I call you my Green Planet. 💚 Somewhere in this big world, you became a place where I feel comfortable being myself.\n\nYou know, there's a dialogue in Majili that says, \"Devudu mana daggara nunchi oka person ni dooram chesthe, antha kante manchi person ni mana life loki pampisthadu.\" I don't know how destiny works, but when I think about my life, I sometimes feel that dialogue describes you. I don't want to compare you with anyone, but after certain experiences, I slowly stopped believing in some things I once loved. I always liked the idea of love, marriage and having a family someday. But because of one person's actions and certain experiences, I started questioning whether the love I dreamed about was even real. There was a time when I genuinely felt that maybe I wasn't worthy of being loved properly. I had so many thoughts that I couldn't even explain to anyone. But then you came into my life, unexpectedly, without any grand entrance, just through one random Snapchat Hi.\n\nNuvvu vachaka, nenu malli peaceful ga night nidrapothunna. Nuvvu vachaka, nenu malli journaling start chesa. I started writing down my thoughts again, expressing my feelings and finding happiness in little things. Nuvvu vachaka, love ante just words, promises or grand gestures kaadhu, someone making you feel comfortable, respected, cared for and understood kuda ani telisindi. The way you care for me, the way you listen to me, the freedom you give me and the little things you do without even realising their importance have slowly made me believe in love again. Sometimes I even catch myself thinking that if I ever get married, I would love to have someone like you beside me. And honestly, there are moments when I wish that person could be you. I know it's a big thought, and I also know we cannot decide our destiny today. But I don't want to hide how genuinely I feel.\n\nOne more thing I've noticed about you is how you sometimes think twice before doing something because you don't want me to feel bad. Maybe you avoid certain things because you know I might not like them or because you worry that I might get hurt. I don't know whether you realise how much I notice these little efforts, but they genuinely mean a lot to me. It makes me feel that my feelings matter to you. But please remember, I never want you to hide your own feelings or sacrifice your happiness just to keep me happy. I want us to understand each other, not silently adjust for each other. I want both of us to feel equally comfortable and free in this bond.\n\nAnd now, there's one more thing I keep thinking about. We're already in a long-distance connection, and soon I'm going to the UK for my Master's, which means the distance between us will become even bigger. Maybe there will be a time difference, different routines, busy university days and moments when our schedules don't match. Maybe sometimes you'll need me, but I'll be miles away. Maybe you'll want to talk when I'm busy with classes, or I'll be sleeping when you're having a difficult day. I know I cannot promise that I'll always be available at the exact moment you need me, and I don't want to make unrealistic promises. But please don't ever think that just because I'm far away, I have stopped caring. Even from another country, I'll want to know how your day went, whether you ate properly, whether something made you happy or whether something is bothering you. I'll still want to listen to your random stories, celebrate your smallest achievements and hear about all the things happening in your life. And whenever you feel like the world is becoming too heavy, you can come and talk to me. You don't have to pretend to be okay with me. I might not always be able to sit beside you or give you a hug when you need one, but I'll always try to make time for you. You spend so much time being there for everyone else, and I hope you know that you deserve someone to be there for you too. I want you to feel that you have a safe place with me, even when we're in two different countries.\n\nI wish I could show you how I see you sometimes. Maybe you see yourself as an ordinary person with your own problems, mistakes, insecurities and imperfections. But I see someone who has gone through difficult things and still finds ways to care for others. Someone who makes me smile through random conversations. Someone whose message can make an ordinary day feel a little more special. Someone who unknowingly brought back a few things I thought I had lost within myself. I don't love an imaginary perfect version of you. You don't have to be perfect, always happy or always available. You can have bad days, make mistakes, be silent, feel low and have your own space. I just want you to be yourself with me, and I promise I'll try to understand you rather than expect you to be perfect.\n\nAnd you know what I love the most? Nenu entha overthink chesthano, nuvvu anthe over-explain chesthav. 🥹❤️ The way you try to make me understand things, the way you explain even the smallest details just so I don't misunderstand anything, and the patience you show while dealing with my thoughts mean so much to me. Sometimes I feel like you understand the way my mind works even before I finish explaining myself. I genuinely love the way you understand me, bangaram. It's such a small thing, but it makes me feel so comfortable and understood. 🤍\n\nI genuinely wish that all the things you've silently prayed for come true. I want to see you achieve your dreams, become successful, make your family proud and experience the happiness you deserve. I hope the problems you've faced become memories that no longer hurt you. I hope you never underestimate yourself, never question your worth and never feel that you have to earn someone's care by doing everything for them. Please take care of yourself, bangaram. Eat properly, sleep peacefully, don't overthink everything and remember that your happiness matters too.\n\nAnd one more little wish that I keep in my heart… I hope the same God who gave you a place in my life without me even asking for someone like you will bless us with a chance to stay together for a lifetime. I don't know whether that's what destiny has planned for us, but I genuinely wish that someday we get to share all those little happinesses together. I want our future to be filled with more happiness than worries, more smiles than tears and more beautiful memories than regrets.\n\nThank you for entering my life. Thank you for giving me the freedom to be myself. Thank you for listening to my nonsense, tolerating my childishness, sharing your little world with me and making me believe that I can feel this way again. You might not even realise how many little changes your presence has brought into my life, but I hope someday you understand how much I appreciate you.\n\nAnd if I could go back to that very first Snapchat conversation, knowing everything I know today, I would still reply to that one little \"Hi\" without thinking twice.\n\nHappy Birthday once again, my bangaram. Please never forget to take care of the person you are. The world already gets so much of your kindness; I hope you save a little of it for yourself too.\n\nYou're not just someone I met randomly . You're someone who made me look forward to the little things in life again. And I'm really, really glad that I got to know you. 🥹💚\n\nWith all my love, care and the biggest hug,\nYour Bangaram 🤍",
        },
        "4": {
            "id": 4,
            "label": "The Person You Are",
            "title": "The Person You Are 💚",
            "sections": [
                {
                    "heading": "His Personality",
                    "text": "You're a person with different sides to your personality. You can be serious when something matters, funny when you're comfortable, and thoughtful in the way you approach things. You have your own way of thinking, your own opinions and your own perspective on life. You don't have to follow everyone else's way of looking at things.",
                    "photo_url": "",
                },
                {
                    "heading": "His Kindness",
                    "text": "You may be an introvert, but that doesn't stop you from being helpful. You don't necessarily need to be surrounded by people or constantly talk to everyone to show that you care. You help people in your own way, and I think that's a beautiful quality. Your kindness doesn't need an audience.",
                    "photo_url": "",
                },
                {
                    "heading": "His Introverted Nature",
                    "text": "You're someone who values personal space and doesn't open up to everyone easily. You have your own little world, and I respect that about you. You don't always need to explain what you're thinking or share everything with everyone. Sometimes your silence is simply your way of being comfortable with yourself.",
                    "photo_url": "",
                },
                {
                    "heading": "His Good Qualities",
                    "text": "Your honesty is something worth appreciating. You have your own opinions and aren't afraid to think independently. I admire your maturity in understanding situations, your patience when dealing with things and the values you hold on to. You don't have to agree with everyone just to fit in, and I hope you never lose that ability to think for yourself.",
                    "photo_url": "",
                },
                {
                    "heading": "His Little Habits",
                    "text": "You have your own way of doing things, your own style of explaining situations and your own reactions to different things. Sometimes you're serious about the smallest details, and sometimes your sense of humour comes out unexpectedly. These little things might seem ordinary to you, but they're part of what makes your personality interesting.",
                    "photo_url": "",
                },
                {
                    "heading": "What Makes You Special",
                    "text": "You are simply special in your own way. There's something about the person you are that makes you different from everyone else. Your thoughts, your values, your honesty and the way you see the world make you who you are. You don't have to do anything extraordinary to be special. You already are, just by being you. And I hope you never forget that. 💚",
                    "photo_url": "",
                },
            ],
        },
        "5": {
            "id": 5,
            "label": "Promises for You",
            "title": "❤️ 4 Promises to You…",
            "promises": [
                        {
                                    "title": "1. A promise to stay willingly ❤️",
                                    "text": "As I said, I promise you one thing… Nuvvu nannu odhu anukune antha varaku, nenu ayithe ninnu odhu anukonu. I don't know what our future holds, but as long as we both want this bond, I'll be here. I just want us to choose each other willingly, without pressure or unrealistic expectations."
                        },
                        {
                                    "title": "2. A promise to be there for you 🫂",
                                    "text": "Neeku life lo entha pedda kastam vachina, nuvvu ontariga feel avvaku. Nenu nee pakkana unta. Manam kalisi undakapoyina sare, nee happiness, nee success, nee peace anni naaku important eh. Mana relationship ki oka name unna lekapoyina, nee meeda na care matram genuine ga untundi. ❤️"
                        },
                        {
                                    "title": "3. A promise to respect your feelings ❤️",
                                    "text": "Nenu ninnu eppudu nannu choose chesuko ani force cheyanu. Edho saradaga mana conversations lo \"Nenu important kadha?\" ani aduguthanu emo, but serious ga matram it's completely your choice. I respect you, your feelings and your decisions. Neeku istam anipinchinappude, neeku nachinappude nannu choose chesuko. Take your own time.\n\nInka okati… Nenu ninnu entha care chesthunnanu kabatti, nuvvu kuda nannu istapadali ani, na kosam edhaina cheyali ani rule em ledhu. Nuvvu na kosam edhaina chesina, adi nee heart nunchi ravali, not because you feel obligated to do it. Mana iddariki future lo \"Appudu nenu ila enduku chesanu?\" ani regret raakudadhu."
                        },
                        {
                                    "title": "4. A promise to understand you 🥺",
                                    "text": "Naa valla neeku eppudaina edhaina problem anipinchina, naa behaviour valla hurt aina, ledha nenu edhaina wrong ga chesthunna ani anipinchina, please naaku direct ga cheppu. Naatho cheppadaniki bhayapadaku. Nenu hurt avuthanu ani nee feelings ni lopala dachukoku.\n\nNenu perfect kaadhu, naalo kuda mistakes untayi. But nee point of view ni ardham chesukovadaniki, nannu nenu change chesukovadaniki eppudu try chesthanu. Nuvvu cheppina prathi sari defend chesukonu, first ninnu ardham chesukovadaniki try chesthanu. Because I don't want you to silently adjust with things that hurt you. I want you to feel that you can tell me anything, without being afraid of how I'll react."
                        }
            ],
            "closing_title": "One last thing… ❤️",
            "closing_text": "I love you, but I don't want my love to become a burden on you. I don't expect you to promise me a future that neither of us can predict. I just want honesty, respect, care and a beautiful bond between us.\nLet's not force tomorrow. Let's be happy with what we have today. ❤️"
        },
        "6": {
            "id": 6, "label": "A Video Just for You", "title": "Something I Want You to Watch",
            "video_url": "/places/surprise-video.mp4", "thumbnail_url": "",
            "caption": "Home 💙🧿 — Happy Birthday, Bangaram ❤️"
        },
        "7": {
            "id": 7,
            "label": "Places We Should Visit",
            "title": "Places on Our Little Bucket List",
            "destinations": [
                {
                    "name": "12 Jyotirlingas",
                    "note": "",
                    "photo_url": "/places/jyotirlingas.png",
                    "stamp": "AIR MAIL",
                },
                {
                    "name": "Prem Mandir, Vrindavan",
                    "note": "",
                    "photo_url": "/places/vrindavan.jpg",
                    "stamp": "POSTCARD",
                },
                {
                    "name": "Eiffel Tower, Paris",
                    "note": "",
                    "photo_url": "/places/paris.jpg",
                    "stamp": "SOUVENIR",
                },
            ],
        },
        "8": {
            "id": 8,
            "label": "The Life I Want to Experience With You",
            "title": "Someday, We Should... ❤️",
            "intro": "Little dreams, special experiences and beautiful memories we can make together.",
            "sections": [
                {
                    "heading": "Places to Visit 🌍",
                    "text": "A place doesn't have to be special; with the right person, even the simplest places become beautiful memories.\n- Watch the sunrise or sunset together at a beach.\n- Visit a beautiful hill station.",
                    "photo_url": "",
                },
                {
                    "heading": "Things to Do Together 🥰",
                    "text": "- Attend each other's graduation ceremony. 🎓\n- Go on a long road trip.\n- Cook together.\n- Go on a movie date.\n- Stay together in the same city.\n- Go on a car drive for the whole day.\n- Dance together.\n- Enjoy the rain together.",
                    "photo_url": "",
                },
                {
                    "heading": "Memories to Create 📸",
                    "text": "- Attend a live concert together.\n- Go on a cruise.\n- Go on a temple date together.\n- Take a train journey together.\n- Have a beachside dinner.",
                    "photo_url": "",
                },
            ],
            "closing": "Someday, let's turn these little wishes into beautiful memories. ❤️",
        },
        "9": {
            "id": 9, "label": "Our Picture Gallery", "title": "Little Moments, Big Memories",
            "photos": [
                {"url": "/places/memory1.jpg", "caption": "My favourite place is right next to you 💙", "frame": "polaroid"},
                {"url": "/places/memory2.png", "caption": "Little mirror selfie, big smile ✨", "frame": "film"},
                {"url": "/places/memory3.jpg", "caption": "Us, matching and happy together 🖤💙", "frame": "polaroid"}
            ]
        },
        "10": {
            "id": 10,
            "label": "A Song for You",
            "title": "This One Reminds Me of You",
            "song_title": "Yedemaina Sakha",
            "artist": "Vikramasimha (2014) • SonyMusicSouthVEVO",
            "cover_url": "/places/song-cover.png",
            "audio_url": "/places/yedemaina-sakha.mp3",
            "youtube_id": "YOC0ppvgWyo",
            "youtube_url": "https://youtu.be/YOC0ppvgWyo?si=h3YqzQCffy9fcxia",
            "message": 'Yedemaina Sakha vidavanu ninnay\nOttuga ottuga chebutunnaley\nTalli thardrilu nerpina paddathi mena\nottuga ottuga chebutunnaley\nOka deepamloney prathibinbham unday\noluchukunduki basalu cheyuchuntini\n\nVindhalalo Vistharini seva seyana\ngundaylallo inti guttu dhachukona\nNinnuminchu athilevaru leru anamata\nchatikonta ne runamnu thirchukuniunta\nChalilo ne edapi kambhali avuta\nNidurinchay samayamlo chirugali avuta\n\nYedemaina Sakha vidavanu ninnay\nOttuga ottuga chebutunnaley\nTalli thardrilu nerpina paddathi mena\nottuga ottuga chebutunnaley\n\nNedu pantham nadu andham kalisina roopam\nkadupulona mosi neku kanuka chestha\nNe manasuni erigi masalu manishai unta\nPanu pina pakamina kotha ruchay istha\nAnya sthree adukuntay addakintuna\nvayasumeruthntay neku ammanavana\nNe khala nijamavadaniki nanu bhadulu istha\nNe skhemam kosamithay pranalu istha\n\nYedemaina Sakha vidavanu ninnay\nOttuga ottuga chebutunnaley\nTalli thardrilu nerpina paddathi mena\nottuga ottuga chebutunnaley\nOka deepamloney prathibinbham unday\noluchukunduki basalu cheyuchuntini\noluchukunduki basalu',
        },
        "11": {
            "id": 11, "label": "One Memory I'll Never Forget", "title": "Our Tirumala Darshanam Together",
            "photo_url": "/places/tirumala.png", "date_label": "Tirumala • Sri Venkateswara Swamy Temple",
            "story": "Our Tirumala Darshanam together ❤️ I never imagined that I would get the chance to visit my favourite God, Lord Venkateswara Swamy, with you. It was something I had always wished for, but I never thought it would become such a beautiful memory with you by my side. The way you showed me Swamy and made that visit so special is a moment I will always cherish. Even today, when I think about that day, it brings a smile to my face. If there is one moment I wish I could experience all over again, it would be that same Tirumala Darshanam with you, but this time, I want us to recreate it wearing our pelli battalu. I want to stand beside you in front of my favourite God, just like we did that day, and make that moment even more special. Out of all the memories we could create, this is the one I wish to relive the most. ❤️"
        },
        "12": {
            "id": 12, "label": "Our Timeline", "title": "A Little Timeline of Us",
            "events": [
                {"date": "29th June 2026", "title": "Request Accepted", "caption": "", "note": "", "photo_url": ""},
                {"date": "8th July 2026", "title": "I Expressed My Feelings", "caption": "", "note": "", "photo_url": ""},
                {"date": "26th August 2026", "title": "He Did Ear Piercing for Me", "caption": "", "note": "", "photo_url": ""},
                {"date": "9th October 2026", "title": "First Meet in Cafe", "caption": "", "note": "", "photo_url": ""},
                {"date": "11th October 2026", "title": "Visited Shivalayam", "caption": "", "note": "", "photo_url": ""},
                {"date": "22nd October 2026", "title": "Together Got Venkateswara Swamy Darshanam", "caption": "", "note": "", "photo_url": ""}
            ],
            "closing_note": "More to go... 💙"
        },
        "13": {
            "id": 13, "label": "Things I Admire About You", "title": "Things I Admire About You ❤️",
            "qualities": [
                {"title": "Quality 01 – Your Patience", "text": "I admire how patient you are, even in difficult situations. You always know how to stay calm and handle things with understanding."},
                {"title": "Quality 02 – Your Loving Heart", "text": "You love people wholeheartedly. When you care about someone, you give them so much love, care and affection."},
                {"title": "Quality 03 – Your Helpful Nature", "text": "You never hesitate to help others. You are always willing to support people whenever they need you, and that's something truly special about you."},
                {"title": "Quality 04 – Your Kindness", "text": "You have a beautiful heart. The way you care for others and make people feel valued is one of the many reasons you are special to me. ❤️"}
            ]
        },
        "14": {
            "id": 14, "label": "Things I'll Always Remember", "title": "Things I Never Want to Forget 🥺❤️",
            "memories": [
                {"title": "Memory 01 – Why Memories Matter", "text": "Memories are probably one of the most beautiful things in our life. Oka person tho memories create cheskovadaniki konni months pattocchu, years pattocchu. Konni sarlu aa person mana life lo eppatiki undakapovachu, but vallatho spend chesina moments, vallapaina manaki unna istam matram alane undipothayi. And I think that's what makes memories so special. Aa moments malli create cheyyalekapoyina, avi manatho eppatiki untayi.", "paper": "cream"},
                {"title": "Memory 02 – The Kakinada Surprise", "text": "And there is one memory I'll always remember. Ninnu chudataniki Vachanu ani cheppadaniki oka abaddham cheppi cover chesanu. I'm sorry for that, but honestly, I wanted to give you a surprise. Nenu ila surprises plan chesedhi naaku chala close anipinche vallaki thappa andhariki cheyyanu. Kakinada ki vachaka kuda, just to see you, oka night antha wait chesanu. Kani appudu kudharaledhu. Maybe appude mana first meeting avvalani ledu emo.", "paper": "dusty-blue"},
                {"title": "Memory 03 – 9th October 2026", "text": "But 9th October 2026... aa date naaku eppatiki gurthundipothundhi anukuntunna. Ninnu kalavadaniki mixed feelings tho wait chesthunna. Nuvvu edhuruga kanipinchagane, naaku teliyakundane blush avvadam start chesanu. Ninnu alane chusthu undipoyanu. Em matladalo, ela react avvalo kuda oka moment ki ardham kaaledhu.", "paper": "lined"},
                {"title": "Memory 04 – Sitting Beside You", "text": "Nee pakkana kurchunnappudu literally naa heartbeat chala fast ga undhi. Adhi fear valla kaadhu, nuvvu naa pakkana unnava ane feeling valla emo. Ninnu intha rojulu tarvatha finally kalisanu ane thought alone was enough to make that moment special. Appudu naaku inka konchem sepu nee pakkana undali anipinchindhi. Time konchem slow ga vellunte bagundu anipinchindhi, but obviously, manam anukunnattu prathi moment ni ekkuva sepu hold cheyyalem kadha.", "paper": "cream"},
                {"title": "Memory 05 – The Moment You Touched Me", "text": "And one thing I don't think I'll ever forget is the moment you touched me. Aa feeling ni exact ga words lo explain cheyyadam naaku raadhu. I don't know how that moment felt for you, but naaku matram adhi chala special. Nenu generally evarini antha easy ga naa daggariki raanivvanu, alantidhi first meeting lone ninnu pattukunnanu. Maybe neeku adhi oka normal moment emo, but naaku matram adhi eppatiki gurthundipoye moment.", "paper": "dusty-blue"},
                {"title": "Memory 06 – Worth the Wait", "text": "Maybe three months wait cheyyadam pedda time kaakapovachu, but manaki chala important aina person ni kalavalani wait chesthunnappudu, aa waiting lo kuda oka excitement untundhi. And finally aa person mana mundhu unnappudu, aa wait antha worth it anipisthundhi.", "paper": "lined"},
                {"title": "Memory 07 – Our First Meeting", "text": "I don't know how many times we'll get to recreate moments like that, but I know one thing for sure our first meeting is something I'll always carry with me. Nuvvu aa day ni ela gurthupettukuntavo naaku telidhu, but naa version lo adhi chala beautiful memory. ❤️", "paper": "cream"}
            ]
        },
        "15": {
            "id": 15, "label": "Open When Life Gets Difficult", "title": "Open This When Things Feel Heavy",
            "envelope_label": "Open When Things Feel Heavy",
            "body": "My love,\nBefore anything else, take a deep breath. Whatever is happening right now, whatever is troubling your mind, I hope you give yourself a little time to breathe. You don't have to figure out your entire life today.\n\nI know I'm going to be far away from you. Soon, there will be countries between us, different time zones, busy schedules and days when all we'll have is a little time to talk. There might be moments when you'll wish I was sitting beside you, and honestly, I'll wish for the same. But I don't want my absence to become a reason for you to stop living your life beautifully.\n\nListen to me, okay?\nStudy well. Complete everything you've started. Give your dreams the time and effort they deserve. Explore the places you've always wanted to visit. Take those little trips, try new things, discover new experiences, and collect memories that you'll someday tell me about. Don't postpone your happiness waiting for me to be physically there.\nI want you to have a beautiful life, even in the moments when I'm not beside you to witness it.\nAnd please, don't ever think you have to be okay every single day. I know you. I know you have your own way of dealing with things, and sometimes you might not even know how to explain what's happening inside your head. You don't have to turn every feeling into words. Just don't be too hard on yourself.\n\nThere is one thing I really want you to understand. You have been someone who gave me the courage to dream beyond what I thought was possible. When I doubted myself, you reminded me that I could do more. You gave me wings without ever asking me to stay where I was comfortable. And now, as I take this step towards a different country and a new chapter, I carry so much of that encouragement with me.\n\nBut I don't want you to forget your own wings while watching me fly.\n\nPlease build your dreams too. Become the person you've always imagined becoming. Don't let difficult days convince you that you're not making progress. Some of the most important things in life happen quietly, without anyone noticing. Trust your pace.\n\nAnd on the days you miss me, don't let that sadness take away the beauty of your day. Think of me as someone who is cheering for you from another part of the world. Somewhere, under a different sky, there is a girl who genuinely wants to see you win, who gets excited about your little achievements and who wishes she could celebrate every milestone right beside you.\n\nI don't want us to measure our love by how many hours we spend together or how quickly we reply. I want us to grow, learn, experience life and still find our way back to each other through all of it.\n\nOne day, I want to hear you say, \"I did it\"\nI want to hear about the places you explored, the dreams you achieved, the things you learned and the person you became along the way.\n\nSo whenever life gets difficult, remember this\nYou don't have to have everything figured out. You don't have to be ahead of anyone. You don't have to pretend to be happy when you're not. Just keep going, one day at a time.\n\nPlease don't make your world smaller because I'm going to be far away. Make it bigger. There is so much waiting for you to experience.\n\nI'll be building my dreams here, and I want you to build yours there. Someday, we'll look back at this distance and realise that we didn't just wait for each other; we grew into better versions of ourselves.\nUntil then, take care of that beautiful heart of yours.\nI believe in you. Always.\nAnd please, be happy. Not just for me, but because you deserve a life that makes you happy.\nWith love, from your girl, somewhere across the world. 🤍🫂"
        },
        "16": {
            "id": 16,
            "label": "Catch My Love 💙",
            "title": "💙 CATCH MY LOVE 💙",
            "prizes": [
                {
                                "title": "Heart 1 – Your Wish Is My Command",
                                "message": "Ask me anything you want, and I'll do it for you. Today, one wish of yours is my command!"
                },
                {
                                "title": "Heart 2 – Dare Me!",
                                "message": "Give me one dare, and I'll do it. Don't give me an easy one! Let's see what you've got."
                },
                {
                                "title": "Heart 3 – Our Future Destination",
                                "message": "Tell me one place you've always wanted to explore with me. Let's add it to our future travel plans!"
                },
                {
                                "title": "Heart 4 – Your Long-Time Wish",
                                "message": "You can ask me for ONE thing you've wanted from me for a long time. This is your chance!"
                },
                {
                                "title": "Heart 5 – A Memory From Our Past",
                                "message": "Choose any date from our past. We'll share our favourite memory from that day and relive that little moment together."
                },
                {
                                "title": "Heart 6 – Sing a Song for Me",
                                "message": "Choose any song you want, and I'll sing it for you. No excuses, no backing out! 😜"
                },
                {
                                "title": "Heart 7 – A Meal Made With Love",
                                "message": "Tell me your favourite food, and I'll cook it with my own hands and serve it to you when we meet. (Except non-veg! 😜)"
                },
                {
                                "title": "Heart 8 – Your Honest Feelings",
                                "message": "Tell me everything you've felt about me from the beginning until now. I want to hear your heart, honestly and without holding back."
                },
                {
                                "title": "Heart 9 – One Promise From Me",
                                "message": "Tell me one thing you want me to promise you, and I'll give you my word if I can genuinely keep it."
                },
                {
                                "title": "Heart 10 – THE GOLDEN TICKET",
                                "message": "Congratulations! You've unlocked the Golden Ticket. This one is different from all the others. Your actual surprise is waiting for the day we meet. Keep this ticket safe until then! ❤️",
                                "is_golden": True
                }
]
        },
        "17": {
            "id": 17, "label": "Through My Eyes", "title": "If Only You Could See Yourself Through My Eyes",
            "photo_url": "",
            "body": "You are my lucky charm, the man who never makes me question whether I am worthy of your love. Nuvvu appudu appudu \"Nuvvu ante naaku istam\" ani cheppakapovachu, but your actions show me how much love you have for me. Sometimes, actions speak louder than words, and you are the perfect example of that. You never fail to make me happy, even on my worst days. You are the man who gave me wings to fly, encouraged me to chase my dreams, and made me believe that I can achieve everything I wish for. You never make me feel that my dreams are too big or my wishes are too much. Instead, you stand beside me and make sure I never stop believing in myself.\n\nThere was a time when I never felt like I was anyone's priority, but you changed that without even making me ask for it. You make me feel like I matter, not just through your words but through the little things you do every single day. Every day, every week, every hour, every minute and every second, you make me feel that I have a special place in your life. You remember my little things, listen to my endless talks, handle my mood swings, tolerate my stubbornness and make even my smallest wishes feel important. You never make me feel like I am difficult to love. You give me the freedom to be myself, the confidence to follow my dreams and the comfort of knowing that someone is always standing behind me.\n\nYou are the kind of man who celebrates my happiness, supports my growth and never feels threatened by my dreams. You don't just say you care; you show it in ways that I will never forget. Your patience, respect, honesty, kindness and consistency make you the greenest flag I could ever ask for. I am blessed to be your person, and I never want to take that blessing for granted. Nenu ee place ni, ee bond ni, ee love ni antha easy ga eppudu vadulukonu. I want to be there for you just as you have always been there for me. I want to celebrate your victories, hold your hand through difficult days and remind you of your worth whenever you forget it.\n\nI wish you could see yourself the way I see you, because then you would understand why I appreciate you so much. You are more than just someone who makes me happy; you are my safe place, my biggest supporter, my lucky charm and one of the most beautiful blessings life has given me. If I could choose one person to stand beside me through every version of life, it would always be you. ❤️"
        },
        "18": {
            "id": 18,
            "label": "5 Star Chocolate Reveal",
            "title": "Someone Has a Sweet Surprise for You! ❤️",
            "prompt_text": "Someone has a sweet surprise for you! ❤️",
            "button_text": "Open Your Surprise 🎁",
            "final_message": "I Love You, Bangaram! ❤️"
        },
        "19": {
            "id": 19, "label": "22 Wishes for Your 22nd Year", "title": "22 Wishes for Your 22nd Year 💙",
            "wishes": DEFAULT_22_WISHES,
            "closing": "22 little wishes, all carrying one hope: that you finally give yourself the happiness you so freely give to others."
        },
        "20": {
            "id": 20, "label": "A Letter From Our Future", "title": "To Us, Somewhere in the Future",
            "body": "Sometimes, when I close my eyes and imagine my future, I don't just see the things I want to achieve or the places I want to visit. I imagine the person I want beside me through all of it. I imagine the little moments, the ordinary days, the unexpected happiness, and all the memories we are yet to create. We're still in our 20s, and we have so much of life left to experience. So many dreams to fulfil, so many responsibilities to handle, so many challenges to overcome, and so many beautiful moments waiting for us. We don't know what tomorrow holds, where life will take us, or whether everything we dream about today will actually happen. But somewhere deep inside my heart, there's one dream that I keep coming back to, no matter how many times I imagine my future… and that dream is to have you in it.\n\nI genuinely want to marry you. I want to build a beautiful life with you, a little world of our own where we both feel loved, safe and happy. Mana own home undali, mana own car, bike undali. Sometimes sudden ga road trip plan cheskoni ekkadikaina vellipovali, different countries travel cheyyali, new places explore cheyyali, enno photographs, memories collect cheskovali. Mana home lo mana iddari happiness, laughter, silly fights anni undali. Mana iddari love ki oka little version la cute kids undali. Vallatho aadukuntu, vallaki stories chepthu, mana childhood memories vallatho malli experience chesthu, oka beautiful family la life enjoy cheyyali.\n\nMarriage ayyaka nee kosam chese chinna chinna things lo na happiness vethukkovali. Morning nuvvu lechaka nee favourite coffee prepare chesi ivvali, sometimes nee kosam nee favourite food cook cheyyali. Nuvvu work nunchi intiki vachaka nee day ela gadichindho vintuu, nee pakkana kurchovali. Nuvvu tired ga unte ninnu pamper cheyyali, inkonni rojulu nenu tired ga unte nuvvu nannu care cheskovali. Mana iddari madhya enni godavalu vachina, entha kopam vachina, entha argue cheskunnna, last ki mana ego kanna mana prema ekkuva undali. Okarini okaram understand cheskuntu, mistakes ni forgive cheskuntu, entha difficult situation vachina okariki okaram vadalakunda malli kalisipovali. I want us to be the kind of couple who can fight over the silliest things and still cannot imagine going to sleep without making things right.\n\nI want to find happiness in the smallest things with you. Kalisi cooking cheyyadam, nee favourite movie chudatam, random ga long drives ki velladam, Sunday roju late ga lechi kalisi breakfast cheyyadam, sometimes without any reason okarini okaram hug cheskovadam. Nuvvu cheppe silly jokes ki navvadam, ninnu tease cheyyadam, nuvvu nannu irritate cheyyadam, malli iddaram kalisi navvukovadam. I don't want every day to be extraordinary. I just want even our most ordinary days to feel special because we have each other.\n\nNaaku expensive life akkarledu, luxurious lifestyle akkarledu, everything perfect ga undalsina avasaram kuda ledhu. Life lo konni rojulu money problems undochu, konni rojulu responsibilities ekkuva avvochu, sometimes things might not go according to our plans. But aa prathi situation lo nuvvu na pakkana, nenu nee pakkana undali. Happy moments lo kalisi celebrate cheyyali, difficult times lo okariki okaram strength avvali. Nuvvu entha weak ga feel ayina nee pakkana neeku support ga nenu undali. Nenu enni problems face chesina, nee daggara naaku oka peaceful place undali. Endhukante naaku kavalsindhi perfect life kaadhu, nuvvu unna life.\n\nAnd there's one thing I imagine very often. I want to achieve all the dreams I have for myself. I want to become the person I've always wanted to be, accomplish the things I've always worked for, and make my own dreams come true. Aa journey lo enni years pattina, enni struggles face chesina, finally oka roju na dreams anni complete cheskoni nee daggariki ravali. Appudu nee mundhu nilabadi, \"Chudu, nenu anukunnavi anni achieve cheskunna. Naa dreams anni complete ayyayi. Ippudu ninnu odilesi ekkadiki ponu. Inka naa life lo nenu chudalani, experience cheyyalani anukune prathi beautiful moment neethone\" ani cheppali.\n\nI want that moment so badly. Because I don't just want you to be a part of my dreams, I want you to be the person with whom I get to live those dreams. I want to celebrate your achievements like they're mine, support you when things don't go right, watch you grow, and be there through every version of you. I want us to grow together without ever making each other feel alone.\n\nI don't know what destiny has planned for us. Marriage avuthundho ledho, future lo em jaruguthundho, life manalni ekkadiki teesukelthundho naaku nijanga teliyadhu. Sometimes aa uncertainty gurinchi alochisthe konchem bhayam kuda vesthundhi. But despite not knowing anything about tomorrow, one thing I know is that I genuinely wish to spend my tomorrows with you. Naa future gurinchi imagine cheskune prathi beautiful picture lo nuvvu unnavu. I don't want you just for a few happy years. I want to experience life with you, through every season, every change, every challenge and every new beginning.\n\nI don't know whether life will give us everything we're dreaming about today, but I genuinely hope it does. I hope one day mana dreams anni nijam avvali, mana own little world undali, mana family undali, mana happiness undali, and most importantly, mana iddaram okari pakkana okaram undali.\n\nAnd honestly, I don't know how our story is going to turn out, but I hope it becomes something beautiful, something we once only imagined while talking about our future. I hope there comes a day when I don't have to wonder what life with you would look like because I'll actually be living it. I want to experience that happiness of having you as my partner, my family, my best friend and my favourite person all at once. Until then, I'll keep working on my dreams, hoping that somewhere at the end of this beautiful journey, there's a life waiting for us that we can proudly call ours. And if that day ever comes, I think I'll have one of the biggest smiles on my face, simply because the person I once wished for is finally standing right in front of me. ❤️\n\nEnni janmalaina nee thoduga undalani korukuntu,\nNee Bharya ❤️🧿"
        },
        "21": {
            "id": 21, "label": "The Final Surprise", "title": "One Last Thing...",
            "message": "Maybe I can't celebrate your birthday beside you, see your smile when you cut the cake, or give you the biggest hug today, but I hope this little surprise makes you feel just how much you mean to me. I wish I could be there to make this day special in all the little ways, but until that happens, I wanted to create something that carries a little piece of my heart. You know, sometimes I wonder how one person can become such a beautiful part of someone's world without even realising it. And somehow, that's exactly what you have become in mine. It's not just about birthdays, special occasions or big moments; it's about having you in my thoughts during the most ordinary parts of my day, wanting to share every little thing with you, and finding happiness in simply knowing you're there. Maybe I can't give you the celebration you deserve today, but I wish I could show you how much happiness your existence brings into my life. My world is within you in ways I probably can't put into words. I hope you always feel loved, valued and appreciated, not just today but every day. And whenever you look back at this little website, I hope it reminds you that somewhere, someone is smiling just because you exist. This is just a small surprise, but every little detail comes with lots of love from me. Until I get to celebrate with you in person, sending you the tightest hug and the sweetest kisses. Happy Birthday, my favourite person. I love you endlessly. ❤️🫂😘",
            "media_url": "",
            "media_type": "image",
            "gift_link": "",
            "gift_label": "Open Your Gift 💙",
            "birthday_message": "Happy 22nd Birthday! 💙"
        }
    }
}


def get_conn():
    os.makedirs(DATA_DIR, exist_ok=True)
    os.makedirs(UPLOADS_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_conn()
    cur = conn.cursor()
    cur.executescript("""
    CREATE TABLE IF NOT EXISTS site_content (
        key TEXT PRIMARY KEY,
        data_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS secrets (
        key TEXT PRIMARY KEY,
        hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        role TEXT NOT NULL,
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS progress (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rate_limits (
        ip_role TEXT PRIMARY KEY,
        attempts INTEGER NOT NULL DEFAULT 0,
        locked_until TEXT
    );
    CREATE TABLE IF NOT EXISTS media (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        original_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        caption TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
    );
    """)
    now = datetime.now(timezone.utc).isoformat()
    for k in ("published", "draft"):
        cur.execute("SELECT key FROM site_content WHERE key = ?", (k,))
        if not cur.fetchone():
            cur.execute(
                "INSERT INTO site_content (key, data_json, updated_at) VALUES (?, ?, ?)",
                (k, json.dumps(DEFAULT_CONTENT), now)
            )
    for k, default_val in (("opened_surprises", []), ("cake_extinguished", []), ("celebration_seen", False)):
        cur.execute("SELECT key FROM progress WHERE key = ?", (k,))
        if not cur.fetchone():
            cur.execute(
                "INSERT INTO progress (key, value_json, updated_at) VALUES (?, ?, ?)",
                (k, json.dumps(default_val), now)
            )
    conn.commit()
    conn.close()


def get_content(key="published"):
    conn = get_conn()
    row = conn.execute("SELECT data_json FROM site_content WHERE key = ?", (key,)).fetchone()
    conn.close()
    if not row:
        return json.loads(json.dumps(DEFAULT_CONTENT))
    return json.loads(row["data_json"])


def save_content(key, data):
    conn = get_conn()
    now = datetime.now(timezone.utc).isoformat()
    conn.execute(
        "INSERT OR REPLACE INTO site_content (key, data_json, updated_at) VALUES (?, ?, ?)",
        (key, json.dumps(data), now)
    )
    conn.commit()
    conn.close()


def get_progress():
    conn = get_conn()
    rows = conn.execute("SELECT key, value_json FROM progress").fetchall()
    conn.close()
    out = {"opened_surprises": [], "cake_extinguished": [], "celebration_seen": False, "claw_result": None}
    for r in rows:
        out[r["key"]] = json.loads(r["value_json"])
    return out


def set_progress(key, value):
    conn = get_conn()
    now = datetime.now(timezone.utc).isoformat()
    conn.execute(
        "INSERT OR REPLACE INTO progress (key, value_json, updated_at) VALUES (?, ?, ?)",
        (key, json.dumps(value), now)
    )
    conn.commit()
    conn.close()
