import { useState } from "react";
import { FOODS, amountText, gramsIn, macrosFor } from "../../utils/foods";
import styles from "./MacroFoodGuide.module.css";

/**
 * Translates macro gram targets into real food amounts.
 * Quantities are per day — not per meal.
 */
function buildFoods(proteinG, carbG, fatG, isVeg) {
  const protein = isVeg
    ? [
        { food: "Greek yogurt",   amount: `${Math.round(proteinG / 0.10 / 10) * 10}g`, note: "~10g protein / 100g" },
        { food: "Paneer",         amount: `${Math.round(proteinG / 0.18 / 10) * 10}g`, note: "~18g protein / 100g" },
        { food: "Lentils (dal)",  amount: `${Math.round(proteinG / 0.09 / 10) * 10}g`, note: "cooked, ~9g / 100g"  },
      ]
    : [
        { food: "Whey protein",   amount: `${(proteinG / 25).toFixed(1)} scoops`,         note: "~25g protein / scoop" },
        { food: "Chicken breast", amount: `${Math.round(proteinG / 0.31 / 10) * 10}g`,   note: "cooked, ~31g / 100g"  },
        { food: "Eggs",           amount: `${Math.round(proteinG / 6)}`,                  note: "large eggs, ~6g each"  },
      ];

  const carbs = [
    { food: "Cooked rice",   amount: `${Math.round(carbG / 0.28 / 10) * 10}g`, note: "white rice, ~28g / 100g" },
    { food: "Oats",          amount: `${Math.round(carbG / 0.60 / 10) * 10}g`, note: "dry oats, ~60g / 100g"   },
    { food: "Sweet potato",  amount: `${Math.round(carbG / 0.20 / 10) * 10}g`, note: "cooked, ~20g / 100g"     },
  ];

  const fats = isVeg
    ? [
        { food: "Olive oil",     amount: `${(fatG / 14).toFixed(1)} tbsp`,       note: "~14g fat / tbsp"    },
        { food: "Almonds",       amount: `${Math.round(fatG / 0.50 / 5) * 5}g`, note: "~50g fat / 100g"    },
        { food: "Peanut butter", amount: `${(fatG / 8).toFixed(1)} tbsp`,        note: "~8g fat / tbsp"     },
      ]
    : [
        { food: "Olive oil",     amount: `${(fatG / 14).toFixed(1)} tbsp`,       note: "~14g fat / tbsp"     },
        { food: "Almonds",       amount: `${Math.round(fatG / 0.50 / 5) * 5}g`, note: "~50g fat / 100g"     },
        { food: "Whole eggs",    amount: `${Math.round(fatG / 5)}`,              note: "~5g fat each (yolk)" },
      ];

  return { protein, carbs, fats };
}

const STAPLES = FOODS.filter((food) => food.staple);

// The same foods and figures Quick Log uses, for one usual serving.
function Staples() {
  return (
    <div className={styles.section}>
      <div className={styles.macroHeader}>
        <span className={styles.macroName}>One serving</span>
        <span className={styles.macroAmount}>protein · kcal</span>
      </div>
      <div className={styles.foods}>
        {STAPLES.map((food) => {
          const [qty, unit] = food.usual;
          const grams = qty * gramsIn(food, unit);
          const { kcal, protein, carbs, fat } = macrosFor(food, grams);
          const size = amountText(qty, unit);
          return (
            <div className={styles.foodRow} key={food.name}>
              <span className={styles.foodAmount}>{protein}g · {kcal}</span>
              <span className={styles.foodName}>{food.name}, {size}</span>
              <span className={styles.foodNote}>{unit === "g" ? "" : `${grams}g · `}{carbs}g carbs, {fat}g fat</span>
            </div>
          );
        })}
      </div>
      <p className={styles.caveat}>Typical figures. Home cooking varies, mostly with oil and ghee.</p>
    </div>
  );
}

const MacroSection = ({ color, label, grams, kcal, foods }) => (
  <div className={`${styles.section} ${styles[color]}`}>
    <div className={styles.macroHeader}>
      <span className={styles.macroName}>{label}</span>
      <span className={styles.macroAmount}>{grams}g · {kcal} kcal</span>
    </div>
    <div className={styles.foods}>
      {foods.map((f) => (
        <div className={styles.foodRow} key={f.food}>
          <span className={styles.foodAmount}>{f.amount}</span>
          <span className={styles.foodName}>{f.food}</span>
          <span className={styles.foodNote}>{f.note}</span>
        </div>
      ))}
    </div>
    <p className={styles.caveat}>Mix and match — these are examples, not a meal plan.</p>
  </div>
);

export default function MacroFoodGuide({ proteinG, carbG, fatG }) {
  const [filter, setFilter] = useState("nonveg"); // "nonveg" | "veg" | "indian"
  const foods = buildFoods(proteinG, carbG, fatG, filter === "veg");

  return (
    <div className={styles.wrap}>
      <div className={styles.topRow}>
        <div className="section-label" style={{ marginBottom: 0, flex: 1 }}>
          {filter === "indian" ? "Indian staples" : `What ${proteinG}g protein looks like`}
        </div>
        <div className={styles.toggle}>
          {[["nonveg", "🍗 Non-veg"], ["veg", "🥦 Veg"], ["indian", "🫓 Indian staples"]].map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              className={`${styles.toggleBtn} ${filter === id ? styles.toggleActive : ""}`}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filter === "indian" ? <Staples /> : (
        <>
          <MacroSection color="p" label="Protein" grams={proteinG} kcal={proteinG * 4} foods={foods.protein} />
          <MacroSection color="c" label="Carbs"   grams={carbG}    kcal={carbG * 4}    foods={foods.carbs}   />
          <MacroSection color="f" label="Fats"    grams={fatG}     kcal={fatG * 9}     foods={foods.fats}    />
        </>
      )}
    </div>
  );
}
