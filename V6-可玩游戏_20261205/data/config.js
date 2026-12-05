(function(r){const c={
  "version": "V6.0",
  "presentation": {
    "main_touch_px": 48,
    "min_gap_px": 8,
    "difference_touch_px": 44,
    "target_step_seconds": 0.1,
    "graybox_reaction_seconds": 2,
    "difference_repeat_lock_seconds": 0.35
  },
  "content_rules": {
    "coverage": "设计与验收参数。模拟器只读取其已实现的规则，手机端需按同名字段接入。",
    "scores": {
      "on_time": 50,
      "activity_max": 30,
      "activity_target": 700,
      "conduct_max": 20,
      "per_catch": 3,
      "ratings": {
        "S": 90,
        "A": 80,
        "B": 65
      },
      "base_meta_divisor": 20,
      "clear_meta": {
        "S": 50,
        "A": 30,
        "B": 20,
        "C": 10
      }
    },
    "stock": {
      "bag_total": 6,
      "per_type": 2
    },
    "salary_overtime_record_minutes": 30,
    "fatigue": {
      "min_previous_records": 2,
      "limit_factor": 0.95
    },
    "high_mood": {
      "tier1": 80,
      "tier2": 200,
      "math_bonus_fraction": 0.1,
      "fetch_speed_bonus_fraction": 0.1,
      "desk_close_reduction": 0.1,
      "min_close": 0.3
    },
    "activity": {
      "quality_start": 1,
      "success_step": 0.1,
      "error_step": 0.1,
      "quality_floor": 1,
      "quality_cap": 1.5,
      "base_prompt_seconds": 10,
      "cat_prompt_seconds": 8,
      "response_seconds": 2,
      "fast_movie": 1.2,
      "close_seconds": {
        "movie": 0.5,
        "fast_movie": 1,
        "phone": 0.4,
        "sleep": 0.6,
        "call": 0.4,
        "smoke": 0.8
      },
      "phone_cooldown": 2,
      "global_bonus_cap": 0.3,
      "location_bonus_cap": 0.3
    },
    "overtime": {
      "supervision_range_seconds": [
        18,
        26
      ],
      "advance_notice_seconds": 3,
      "fast_bonus": 4,
      "fast_complete_seconds": 20
    },
    "events": {
      "per_day": [
        1,
        2,
        2,
        3,
        3
      ],
      "pressure_per_day": [
        0,
        1,
        1,
        1,
        1
      ],
      "min_gap": 45,
      "near_inspection_delay": 5,
      "max_deferral": 30,
      "tea_break": {
        "weight": 30,
        "available": 30,
        "accept": 15,
        "decline": 5,
        "decline_suspicion": -3
      },
      "lookout": {
        "weight": 25,
        "extra_notice": 5
      },
      "meeting": {
        "weight": 15,
        "notice": 25,
        "duration": 15,
        "suspicion": -5
      },
      "client": {
        "weight": 10,
        "steps": 3,
        "seconds_per_step": 2,
        "reward": 20,
        "suspicion": -10
      },
      "tour": {
        "weight": 8,
        "effect": 30,
        "notice_cut": 3
      },
      "favor": {
        "weight": 7,
        "minimum_free": 40,
        "reward": 25
      },
      "comfort": {
        "weight": 5,
        "hearts_at_most": 2,
        "heal": 1,
        "max_week": 1
      },
      "cat": {
        "period": 15,
        "chance": 0.08,
        "reward": 10,
        "notice_cut": 2
      }
    },
    "draw": {
      "slots": 3,
      "per_week": 4,
      "weights": {
        "common": 70,
        "rare": 25,
        "epic": 5
      },
      "max_epic": 1,
      "first_common": true
    },
    "skills": {
      "shoes": 0.85,
      "shortcut_seconds": 2,
      "sprint_uses_daily": 1,
      "cat_bonus": 0.2,
      "desk_rate": 2,
      "stealth_catch_suspicion": 15,
      "cat_cap": 1.7,
      "mask_weekly": 1,
      "lookout_seconds": 5,
      "trust_on_time": -12,
      "leverage_weekly": 1,
      "overtime_help": 0.2,
      "math_bonus": 0.1,
      "puzzle_hint": 1,
      "errand_extra": 10,
      "global_bonus": 0.1,
      "discount_factor": 0.8,
      "stock_tea_gift_per_day": 1,
      "mood_cap_upgrade": 600,
      "travel_min_fraction": 0.65
    },
    "evidence": {
      "first_time_target": [
        0.75,
        0.85
      ],
      "learning_target_min": 0.95,
      "first_backbone_target": [
        0.25,
        0.45
      ],
      "learning_backbone_target": [
        0.75,
        0.9
      ],
      "attribution_target": 0.9,
      "initial_usability_players": 20,
      "first_starts_followed": 50
    }
  },
  "weekend": {
    "days": [
      "周六",
      "周日"
    ],
    "home": {
      "heart_gain": 1,
      "outcomes": [
        {
          "id": "skip",
          "weight": 55,
          "spend": "fixed",
          "yuan": 0
        },
        {
          "id": "parcel",
          "weight": 25,
          "spend": "fixed",
          "yuan": 30
        },
        {
          "id": "cart",
          "weight": 15,
          "spend": "fixed",
          "yuan": 180
        },
        {
          "id": "all",
          "weight": 5,
          "spend": "all"
        }
      ]
    },
    "outings": [
      {
        "id": "walk",
        "label": "早餐公园散步",
        "yuan": 20,
        "heart_gain": 1
      },
      {
        "id": "cinema",
        "label": "电影加晚餐",
        "yuan": 60,
        "heart_gain": 2
      },
      {
        "id": "trip",
        "label": "近郊一日游",
        "yuan": 120,
        "heart_gain": 3
      }
    ],
    "shift_seconds": 180,
    "shifts": [
      {
        "tasks": [
          {
            "kind": "puzzle",
            "at": 0,
            "limit": 65,
            "median": 35
          },
          {
            "kind": "fetch",
            "at": 95,
            "limit": 45,
            "median": 25.5
          }
        ],
        "check_at": 155
      },
      {
        "tasks": [
          {
            "kind": "math",
            "at": 0,
            "limit": 90,
            "median": 65
          },
          {
            "kind": "difference",
            "at": 110,
            "limit": 50,
            "median": 36
          }
        ],
        "check_at": 55
      }
    ],
    "working_warning_seconds": 25,
    "overtime_inspection_range": [
      18,
      26
    ],
    "overtime_warning_seconds": 3,
    "task_units": {
      "difference": 4,
      "puzzle": 9,
      "math": 20,
      "fetch": 2
    }
  },
  "seed": 20261203,
  "simulation_runs_per_profile": 2000,
  "step_seconds": 0.5,
  "day_seconds": 300,
  "initial_hearts": 3,
  "max_hearts": 5,
  "mood_cap": 500,
  "on_time_mood": 15,
  "perfect_mood": 30,
  "overtime_mood": 8,
  "base_recovery": 1,
  "on_time_recovery_count": 3,
  "daily_recovery_cap": 2,
  "suspicion": {
    "catch": 25,
    "timeout": 10,
    "on_time": -8,
    "pass": -5,
    "errand": -10,
    "overtime_catch": 30,
    "warning_coefficient": 0.07
  },
  "overtime_model": {
    "baseline_fishing_catch_chance": 0,
    "sensitivity_fishing_catch_chances": [
      0.1,
      0.2
    ],
    "assumption": "Baseline agents finish the backlog by working and do not fish during overtime. A positive chance is a simplified proxy for overtime-fishing catches used only in sensitivity runs; the shipped P1 rule is the 18-26s supervision bar with a 3s warning, not this fixed probability."
  },
  "endings": {
    "godfather": {
      "on_time": 13,
      "fished": 700,
      "caught": 3,
      "requires_secret": true,
      "requires_leverage": true,
      "modeled": true
    },
    "excellent": {
      "on_time": 16,
      "overtime_records_max": 1,
      "caught_max": 1
    },
    "overtime_horse": {
      "overtime_records_min": 5,
      "hearts_max": 2
    },
    "backbone": {
      "on_time": 12,
      "fished": 450,
      "caught_max": 3,
      "hearts_min": 3
    }
  },
  "locations": {
    "desk": {
      "rate": 1,
      "distance": 0
    },
    "corridor": {
      "rate": 2,
      "distance": 7
    },
    "bathroom": {
      "rate": 3,
      "distance": 12
    },
    "balcony": {
      "rate": 4,
      "distance": 16
    },
    "garden": {
      "rate": 5,
      "distance": 20
    }
  },
  "economy": {
    "coffee": {
      "price": 40,
      "daily_stock": 1,
      "unlock_day": 1,
      "extra_seconds": 15
    },
    "warning_card": {
      "price": 50,
      "daily_stock": 1,
      "unlock_day": 1,
      "extra_seconds": 5
    },
    "shoes": {
      "price": 55,
      "daily_stock": 1,
      "unlock_day": 2,
      "return_multiplier": 0.75
    },
    "mask": {
      "price": 90,
      "daily_stock": 1,
      "unlock_day": 2
    },
    "headset": {
      "price": 130,
      "daily_stock": 1,
      "unlock_day": 3
    },
    "tea": {
      "price": 160,
      "daily_stock": 1,
      "weekly_stock": 2,
      "unlock_day": 3
    },
    "leverage": {
      "price": 180,
      "daily_stock": 1,
      "weekly_stock": 1,
      "unlock_day": 4,
      "requires_secret": true
    },
    "insurance_activations_per_day": 1,
    "item_activation_seconds": 2,
    "task_extension_cap_seconds": 20,
    "backpack_capacity": 6,
    "item_stack_cap": 2
  },
  "days": [
    {
      "day": 1,
      "warning_base": 30,
      "warning_floor": 26,
      "warning_jitter": 0,
      "visit_gap": 55,
      "extra_visits": [
        1,
        1
      ],
      "fixed_extra": [
        275
      ],
      "fake_probability": 0,
      "fatigue": false,
      "tasks": [
        {
          "kind": "puzzle",
          "at": 0,
          "limit": 75,
          "median": 35
        },
        {
          "kind": "fetch",
          "at": 95,
          "limit": 45,
          "median": 25.5
        },
        {
          "kind": "math",
          "at": 160,
          "limit": 120,
          "median": 65
        }
      ]
    },
    {
      "day": 2,
      "warning_base": 27,
      "warning_floor": 23,
      "warning_jitter": 2,
      "visit_gap": 45,
      "extra_visits": [
        1,
        2
      ],
      "fake_probability": 0,
      "fatigue": false,
      "tasks": [
        {
          "kind": "difference",
          "at": 0,
          "limit": 70,
          "median": 40
        },
        {
          "kind": "math",
          "at": 90,
          "limit": 110,
          "median": 65
        },
        {
          "kind": "fetch",
          "at": 220,
          "limit": 55,
          "median": 27
        }
      ]
    },
    {
      "day": 3,
      "warning_base": 26,
      "warning_floor": 22,
      "warning_jitter": 2,
      "visit_gap": 45,
      "extra_visits": [
        1,
        1
      ],
      "fake_probability": 0,
      "fatigue": false,
      "tasks": [
        {
          "kind": "puzzle",
          "at": 0,
          "limit": 70,
          "median": 48
        },
        {
          "kind": "fetch",
          "at": 90,
          "limit": 50,
          "median": 28
        },
        {
          "kind": "difference",
          "at": 160,
          "limit": 100,
          "median": 50
        }
      ]
    },
    {
      "day": 4,
      "warning_base": 25,
      "warning_floor": 21,
      "warning_jitter": 2,
      "visit_gap": 45,
      "extra_visits": [
        2,
        2
      ],
      "fake_probability": 0.1,
      "fatigue": true,
      "tasks": [
        {
          "kind": "math",
          "at": 0,
          "limit": 90,
          "median": 68
        },
        {
          "kind": "fetch",
          "at": 110,
          "limit": 40,
          "median": 27
        },
        {
          "kind": "puzzle",
          "at": 170,
          "limit": 35,
          "median": 26
        },
        {
          "kind": "difference",
          "at": 225,
          "limit": 55,
          "median": 37
        }
      ]
    },
    {
      "day": 5,
      "warning_base": 25,
      "warning_floor": 20,
      "warning_jitter": 2,
      "visit_gap": 45,
      "extra_visits": [
        2,
        2
      ],
      "fake_probability": 0.15,
      "fatigue": true,
      "tasks": [
        {
          "kind": "difference",
          "at": 0,
          "limit": 50,
          "median": 39
        },
        {
          "kind": "math",
          "at": 70,
          "limit": 90,
          "median": 72
        },
        {
          "kind": "fetch",
          "at": 180,
          "limit": 35,
          "median": 29
        },
        {
          "kind": "puzzle",
          "at": 235,
          "limit": 45,
          "median": 31
        }
      ]
    }
  ],
  "profiles": {
    "first_time": {
      "label": "首次接触",
      "speed": 1.22,
      "work_cv": 0.34,
      "delay_fraction": 0.55,
      "miss_warning": 0.16,
      "reaction": 2.8,
      "reaction_sigma": 0.65,
      "greed_seconds": 4,
      "quality": 1.05,
      "outside_chance": 0.65,
      "risk_aware": false,
      "shop": true,
      "assumption": true
    },
    "learning": {
      "label": "已学会规则",
      "speed": 1,
      "work_cv": 0.24,
      "delay_fraction": 0.4,
      "miss_warning": 0.08,
      "reaction": 1.8,
      "reaction_sigma": 0.5,
      "greed_seconds": 2,
      "quality": 1.15,
      "outside_chance": 0.6,
      "risk_aware": true,
      "shop": true,
      "assumption": true
    },
    "skilled": {
      "label": "熟练操作",
      "speed": 0.82,
      "work_cv": 0.16,
      "delay_fraction": 0.2,
      "miss_warning": 0.025,
      "reaction": 1.1,
      "reaction_sigma": 0.3,
      "greed_seconds": 0.5,
      "quality": 1.25,
      "outside_chance": 0.7,
      "risk_aware": true,
      "shop": true,
      "assumption": true
    },
    "work_only": {
      "label": "只工作",
      "speed": 1,
      "work_cv": 0.24,
      "delay_fraction": 0,
      "miss_warning": 0.08,
      "reaction": 1.8,
      "reaction_sigma": 0.5,
      "greed_seconds": 0,
      "quality": 1,
      "outside_chance": 0,
      "risk_aware": true,
      "shop": false,
      "no_fishing": true,
      "assumption": true
    },
    "desk_only": {
      "label": "只在工位摸鱼",
      "speed": 1,
      "work_cv": 0.24,
      "delay_fraction": 0.4,
      "miss_warning": 0.08,
      "reaction": 1.8,
      "reaction_sigma": 0.5,
      "greed_seconds": 2,
      "quality": 1.15,
      "outside_chance": 0,
      "risk_aware": true,
      "shop": true,
      "assumption": true
    },
    "garden_only": {
      "label": "离岗只去花园",
      "speed": 1,
      "work_cv": 0.24,
      "delay_fraction": 0.4,
      "miss_warning": 0.08,
      "reaction": 1.8,
      "reaction_sigma": 0.5,
      "greed_seconds": 2,
      "quality": 1.15,
      "outside_chance": 1,
      "risk_aware": false,
      "shop": true,
      "force_location": "garden",
      "assumption": true
    },
    "greedy": {
      "label": "只摸鱼忽略任务",
      "speed": 1,
      "work_cv": 0.24,
      "delay_fraction": 1,
      "miss_warning": 0.24,
      "reaction": 3,
      "reaction_sigma": 0.7,
      "greed_seconds": 9,
      "quality": 1.15,
      "outside_chance": 0.9,
      "risk_aware": false,
      "shop": true,
      "skip_work": true,
      "assumption": true
    },
    "godfather_hunter": {
      "label": "教父专项·主动离岗",
      "speed": 0.82,
      "work_cv": 0.16,
      "delay_fraction": 0.1,
      "miss_warning": 0.025,
      "reaction": 1.1,
      "reaction_sigma": 0.3,
      "greed_seconds": 0.5,
      "quality_method": "以1.0起步，每次按期互动成功后按活动规则提升质量；工位使用快进电影。",
      "outside_chance": 1,
      "risk_aware": false,
      "shop": true,
      "assumption": true,
      "seek_secret": true,
      "model_target_policy": true
    }
  },
  "salary": {
    "tick_seconds": 5,
    "yuan_per_tick": 2,
    "reprimand_deduction": 30
  },
  "confrontation": {
    "success_probability": 0.15,
    "failed_suspicion_bonus": 10,
    "model_rebuttal_probability": 0.5
  },
  "leader": {
    "inspection_seconds": 1.5,
    "return_seconds": 8,
    "min_office_seconds": 6,
    "shortest_route_seconds": 18,
    "lock_lead_seconds": 36,
    "visual_look_seconds": 2,
    "route_weights": {
      "direct": 55,
      "corridor": 25,
      "balcony": 20
    }
  },
  "map_targets": {
    "unit": "seconds",
    "assumption": true,
    "desk": 0,
    "corridor": 7,
    "bathroom": 12,
    "balcony": 16,
    "garden": 20,
    "files": 10,
    "printer": 8,
    "shop": 8,
    "colleague": 5,
    "sit_seconds": 0.5
  },
  "secret": {
    "weekday": 4,
    "task_kind": "fetch",
    "confirmation": "on_time_return",
    "aggressive_policy_only": true
  }
}
;if(typeof module==="object")module.exports=c;else r.V6Config=c;})(globalThis);
