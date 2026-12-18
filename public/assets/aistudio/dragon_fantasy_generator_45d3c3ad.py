import random

def generate_disney_text():
    adjectives = [
        "brave", "enchanted", "magical", "charming", "loyal", "kind",
        "courageous", "sweet", "dreamy", "heroic", "sparkling", "friendly",
        "wondrous", "gleaming", "joyful", "whimsical", "vibrant", "singing"
    ]
    nouns = [
        "princess", "prince", "castle", "kingdom", "hero", "heroine",
        "friendship", "magic", "song", "dream", "adventure", "forest",
        "villain", "sidekick", "sparkle", "wish", "flower", "heart",
        "journey", "destiny", "happily-ever-after", "secret", "grotto", "palace"
    ]
    verbs = [
        "sings", "dances", "dreams", "explores", "rescues", "befriends",
        "inspires", "sparkles", "wishes", "conquers", "discovers", "believes",
        "charms", "unites", "overcomes", "journeys", "protects", "learns", "flies"
    ]
    adverbs = [
        "happily", "sweetly", "bravely", "kindly", "gently", "dreamily",
        "loyally", "magically", "brightly", "swiftly", "courageously",
        "tenderly", "joyfully", "wonderfully", "sincerely"
    ]
    prepositions = ["across", "through", "beyond", "within", "above", "near", "into", "from", "on", "of", "with"]

    sentence_structures = [
        "The {adj1} {noun1} {verb1} {adv1} {prep1} the {adj2} {noun2}.",
        "A {adj1} {noun1}, {adv1} {verb1}, {prep1} a {adj2} {noun2}.",
        "An {adj1} {noun1} {verb1} {adv1}, creating a {adj2} {noun2}.",
        "Amidst the {adj1} {noun1}, an {adj2} {noun2} {verb1} {adv1}.",
        "Where the {adj1} {noun1} {verb1}, a {adj2} {noun2} {adv1} {action}.",
        "From the {adj1} {noun1}, a {adj2} {noun2} {verb1} {adv1}."
    ]

    action_choices = random.choice(["awaits", "sparkles", "blossoms", "unfolds", "believes"])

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
        adj2=adj2, noun2=noun2, action=action_choices
    )

    return sentence.capitalize()

if __name__ == "__main__":
    print("Welcome to the 90s Disney Adventure Text Generator!\n")
    print("Get ready for a magical journey and a happy ending!\n")
    for _ in range(5):
        print(generate_disney_text())
