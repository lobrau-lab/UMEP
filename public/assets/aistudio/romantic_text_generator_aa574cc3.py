import random

def generate_romantic_text():
    adjectives = [
        "tender", "sweet", "gentle", "radiant", "cherished", "velvet",
        "soft", "golden", "fragrant", "dreamy", "passionate", "thoughtful",
        "warm", "loving", "enchanted", "precious", "beautiful", "intimate"
    ]
    nouns = [
        "heart", "flower", "kiss", "embrace", "whisper", "dream",
        "star", "moonlight", "chocolate", "moment", "melody", "soul",
        "treasure", "gem", "rose", "smile", "devotion", "affection", "promise"
    ]
    verbs = [
        "blooms", "cherishes", "whispers", "embraces", "dances", "shines",
        "adores", "melts", "glimmers", "awakens", "connects", "inspires",
        "soothes", "captures", "unites", "blossoms", "sweetens", "thrills"
    ]
    adverbs = [
        "gently", "sweetly", "tenderly", "eternally", "passionately", "softly",
        "deeply", "warmly", "sincerely", "devotedly", "fondly", "happily",
        "gracefully", "thoughtfully"
    ]
    prepositions = ["under", "above", "through", "beyond", "within", "near", "across", "beneath", "among", "towards", "with", "for"]

    sentence_structures = [
        "The {adj1} {noun1} {verb1} {adv1} {prep1} the {adj2} {noun2}.",
        "A {adj1} {noun1}, {adv1} {verb1}, {prep1} a {adj2} {noun2}.",
        "An {adj1} {noun1} {verb1} {adv1}, creating a {adj2} {noun2}.",
        "Amidst the {adj1} {noun1}, an {adj2} {noun2} {verb1} {adv1}.",
        "Where the {adj1} {noun1} {verb1}, a {adj2} {noun2} {adv1} {hides_or_appears}.",
        "From the {adj1} {noun1}, a {adj2} {noun2} {verb1} {adv1}."
    ]

    hides_or_appears = random.choice(["unfolds", "blossoms", "envelops"])

    # Pick random words for each category
    adj1 = random.choice(adjectives)
    adj2 = random.choice(adjectives)
    noun1 = random.choice(nouns)
    noun2 = random.choice(nouns)
    verb1 = random.choice(verbs)
    adv1 = random.choice(adverbs)
    prep1 = random.choice(prepositions)

    # Choose a random sentence structure and fill it
    sentence = random.choice(sentence_structures).format(
        adj1=adj1, noun1=noun1, verb1=verb1, adv1=adv1, prep1=prep1,
        adj2=adj2, noun2=noun2, hides_or_appears=hides_or_appears
    )

    return sentence.capitalize()

if __name__ == "__main__":
    print("Welcome to the Romantic Text Generator!")
    print("Here are some loving thoughts for you...\n")
    for _ in range(5):
        print(generate_romantic_text())
