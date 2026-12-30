export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string
          email: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          user_id?: string
        }
        Relationships: []
      }
      bundle_items: {
        Row: {
          bundle_id: string
          format: Database["public"]["Enums"]["format_key"] | null
          frame_led: boolean
          id: string
          product_id: string
          qty: number
          sort: number
          variant_id: string | null
          with_frame: boolean
        }
        Insert: {
          bundle_id: string
          format?: Database["public"]["Enums"]["format_key"] | null
          frame_led?: boolean
          id?: string
          product_id: string
          qty?: number
          sort?: number
          variant_id?: string | null
          with_frame?: boolean
        }
        Update: {
          bundle_id?: string
          format?: Database["public"]["Enums"]["format_key"] | null
          frame_led?: boolean
          id?: string
          product_id?: string
          qty?: number
          sort?: number
          variant_id?: string | null
          with_frame?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "bundle_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          blurb: string
          id: string
          image: string
          name: string
          slug: string
          sort: number
          updated_at: string
        }
        Insert: {
          blurb: string
          id?: string
          image: string
          name: string
          slug: string
          sort?: number
          updated_at?: string
        }
        Update: {
          blurb?: string
          id?: string
          image?: string
          name?: string
          slug?: string
          sort?: number
          updated_at?: string
        }
        Relationships: []
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          ends_at: string | null
          id: string
          kind: Database["public"]["Enums"]["coupon_kind"]
          max_uses: number | null
          min_subtotal: number
          note: string
          starts_at: string | null
          updated_at: string
          uses: number
          value: number
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          ends_at?: string | null
          id?: string
          kind: Database["public"]["Enums"]["coupon_kind"]
          max_uses?: number | null
          min_subtotal?: number
          note?: string
          starts_at?: string | null
          updated_at?: string
          uses?: number
          value: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["coupon_kind"]
          max_uses?: number | null
          min_subtotal?: number
          note?: string
          starts_at?: string | null
          updated_at?: string
          uses?: number
          value?: number
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          id: string
          question: string
          sort: number
        }
        Insert: {
          answer: string
          id?: string
          question: string
          sort?: number
        }
        Update: {
          answer?: string
          id?: string
          question?: string
          sort?: number
        }
        Relationships: []
      }
      guide_chapters: {
        Row: {
          body: string
          guide_id: string
          id: string
          sort: number
          title: string
        }
        Insert: {
          body: string
          guide_id: string
          id?: string
          sort?: number
          title: string
        }
        Update: {
          body?: string
          guide_id?: string
          id?: string
          sort?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "guide_chapters_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
        ]
      }
      guides: {
        Row: {
          description: string
          icon: string
          id: string
          pages: number
          slug: string
          sort: number
          title: string
        }
        Insert: {
          description: string
          icon?: string
          id?: string
          pages?: number
          slug: string
          sort?: number
          title: string
        }
        Update: {
          description?: string
          icon?: string
          id?: string
          pages?: number
          slug?: string
          sort?: number
          title?: string
        }
        Relationships: []
      }
      order_emails: {
        Row: {
          kind: string
          order_id: string
          queued_at: string
          request_id: number | null
        }
        Insert: {
          kind: string
          order_id: string
          queued_at?: string
          request_id?: number | null
        }
        Update: {
          kind?: string
          order_id?: string
          queued_at?: string
          request_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_emails_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_line_members: {
        Row: {
          format: Database["public"]["Enums"]["format_key"] | null
          frame_led: boolean
          id: string
          image: string
          name: string
          order_line_id: string
          product_id: string | null
          qty: number
          slug: string
          sort: number
          variant_id: string | null
          variant_label: string
          with_frame: boolean
        }
        Insert: {
          format?: Database["public"]["Enums"]["format_key"] | null
          frame_led?: boolean
          id?: string
          image?: string
          name: string
          order_line_id: string
          product_id?: string | null
          qty?: number
          slug: string
          sort?: number
          variant_id?: string | null
          variant_label?: string
          with_frame?: boolean
        }
        Update: {
          format?: Database["public"]["Enums"]["format_key"] | null
          frame_led?: boolean
          id?: string
          image?: string
          name?: string
          order_line_id?: string
          product_id?: string | null
          qty?: number
          slug?: string
          sort?: number
          variant_id?: string | null
          variant_label?: string
          with_frame?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "order_line_members_order_line_id_fkey"
            columns: ["order_line_id"]
            isOneToOne: false
            referencedRelation: "order_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_line_members_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_line_members_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_lines: {
        Row: {
          bundle: boolean
          format: Database["public"]["Enums"]["format_key"] | null
          frame_led: boolean
          id: string
          image: string
          name: string
          order_id: string
          product_id: string | null
          qty: number
          slug: string
          unit_price: number
          variant_id: string | null
          variant_label: string
          with_frame: boolean
        }
        Insert: {
          bundle?: boolean
          format?: Database["public"]["Enums"]["format_key"] | null
          frame_led?: boolean
          id?: string
          image?: string
          name: string
          order_id: string
          product_id?: string | null
          qty?: number
          slug: string
          unit_price: number
          variant_id?: string | null
          variant_label?: string
          with_frame?: boolean
        }
        Update: {
          bundle?: boolean
          format?: Database["public"]["Enums"]["format_key"] | null
          frame_led?: boolean
          id?: string
          image?: string
          name?: string
          order_id?: string
          product_id?: string | null
          qty?: number
          slug?: string
          unit_price?: number
          variant_id?: string | null
          variant_label?: string
          with_frame?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "order_lines_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_lines_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_lines_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_notes: {
        Row: {
          at: string
          author: string
          body: string
          id: string
          order_id: string
        }
        Insert: {
          at?: string
          author?: string
          body: string
          id?: string
          order_id: string
        }
        Update: {
          at?: string
          author?: string
          body?: string
          id?: string
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_notes_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_events: {
        Row: {
          at: string
          id: string
          note: string | null
          order_id: string
          status: Database["public"]["Enums"]["order_status"]
        }
        Insert: {
          at?: string
          id?: string
          note?: string | null
          order_id: string
          status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          at?: string
          id?: string
          note?: string | null
          order_id?: string
          status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_status_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          attribution: Json | null
          basket_id: string | null
          client_ip: string | null
          client_user_agent: string | null
          coupon_code: string
          created_at: string
          customer_email: string
          customer_name: string
          customer_phone: string
          discount: number
          gateway_ref: string | null
          gateway_session_id: string | null
          id: string
          meta_fbc: string | null
          meta_fbp: string | null
          meta_reported_at: string | null
          number: string
          payment_attempt: number
          payment_method: string
          ship_city: string
          ship_country: string
          ship_line1: string
          ship_line2: string | null
          ship_postcode: string
          ship_province: string
          shipping: number
          shipping_method: Database["public"]["Enums"]["shipping_method"]
          source: Database["public"]["Enums"]["order_source"]
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          tracking_courier: string | null
          tracking_number: string | null
          updated_at: string
        }
        Insert: {
          attribution?: Json | null
          basket_id?: string | null
          client_ip?: string | null
          client_user_agent?: string | null
          coupon_code?: string
          created_at?: string
          customer_email: string
          customer_name: string
          customer_phone?: string
          discount?: number
          gateway_ref?: string | null
          gateway_session_id?: string | null
          id?: string
          meta_fbc?: string | null
          meta_fbp?: string | null
          meta_reported_at?: string | null
          number?: string
          payment_attempt?: number
          payment_method?: string
          ship_city: string
          ship_country?: string
          ship_line1: string
          ship_line2?: string | null
          ship_postcode?: string
          ship_province?: string
          shipping?: number
          shipping_method?: Database["public"]["Enums"]["shipping_method"]
          source?: Database["public"]["Enums"]["order_source"]
          status?: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          tracking_courier?: string | null
          tracking_number?: string | null
          updated_at?: string
        }
        Update: {
          attribution?: Json | null
          basket_id?: string | null
          client_ip?: string | null
          client_user_agent?: string | null
          coupon_code?: string
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string
          discount?: number
          gateway_ref?: string | null
          gateway_session_id?: string | null
          id?: string
          meta_fbc?: string | null
          meta_fbp?: string | null
          meta_reported_at?: string | null
          number?: string
          payment_attempt?: number
          payment_method?: string
          ship_city?: string
          ship_country?: string
          ship_line1?: string
          ship_line2?: string | null
          ship_postcode?: string
          ship_province?: string
          shipping?: number
          shipping_method?: Database["public"]["Enums"]["shipping_method"]
          source?: Database["public"]["Enums"]["order_source"]
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          tracking_courier?: string | null
          tracking_number?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      payment_events: {
        Row: {
          basket_id: string | null
          event_id: string
          event_type: string
          received_at: string
        }
        Insert: {
          basket_id?: string | null
          event_id: string
          event_type: string
          received_at?: string
        }
        Update: {
          basket_id?: string | null
          event_id?: string
          event_type?: string
          received_at?: string
        }
        Relationships: []
      }
      product_categories: {
        Row: {
          category: string
          product_id: string
        }
        Insert: {
          category: string
          product_id: string
        }
        Update: {
          category?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["name"]
          },
          {
            foreignKeyName: "product_categories_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt: string
          id: string
          product_id: string
          sort: number
          url: string
        }
        Insert: {
          alt?: string
          id?: string
          product_id: string
          sort?: number
          url: string
        }
        Update: {
          alt?: string
          id?: string
          product_id?: string
          sort?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          id: string
          in_stock: boolean | null
          label: string
          price: number
          product_id: string
          sort: number
          stock: number
        }
        Insert: {
          id?: string
          in_stock?: boolean | null
          label: string
          price: number
          product_id: string
          sort?: number
          stock?: number
        }
        Update: {
          id?: string
          in_stock?: boolean | null
          label?: string
          price?: number
          product_id?: string
          sort?: number
          stock?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_videos: {
        Row: {
          id: string
          product_id: string
          provider: string
          sort: number
          src: string
          title: string
        }
        Insert: {
          id?: string
          product_id: string
          provider: string
          sort: number
          src: string
          title?: string
        }
        Update: {
          id?: string
          product_id?: string
          provider?: string
          sort?: number
          src?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_videos_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          blurb: string
          bundle_price: number
          category: string | null
          created_at: string
          description: string
          edition: string
          featured: boolean
          id: string
          in_stock: boolean | null
          kind: Database["public"]["Enums"]["product_kind"]
          manual_bytes: number
          manual_name: string
          manual_url: string
          name: string
          pieces: number
          price_boxed: number
          price_built: number
          price_frame: number
          price_frame_led: number
          price_frame_plain: number
          scale: string
          sells_boxed: boolean
          sells_built: boolean
          sells_framed: boolean
          slug: string
          stock: number
          swatch: string
          team: string
          updated_at: string
        }
        Insert: {
          blurb: string
          bundle_price?: number
          category?: string | null
          created_at?: string
          description: string
          edition?: string
          featured?: boolean
          id?: string
          in_stock?: boolean | null
          kind?: Database["public"]["Enums"]["product_kind"]
          manual_bytes?: number
          manual_name?: string
          manual_url?: string
          name: string
          pieces?: number
          price_boxed: number
          price_built: number
          price_frame?: number
          price_frame_led?: number
          price_frame_plain?: number
          scale?: string
          sells_boxed?: boolean
          sells_built?: boolean
          sells_framed?: boolean
          slug: string
          stock?: number
          swatch?: string
          team: string
          updated_at?: string
        }
        Update: {
          blurb?: string
          bundle_price?: number
          category?: string | null
          created_at?: string
          description?: string
          edition?: string
          featured?: boolean
          id?: string
          in_stock?: boolean | null
          kind?: Database["public"]["Enums"]["product_kind"]
          manual_bytes?: number
          manual_name?: string
          manual_url?: string
          name?: string
          pieces?: number
          price_boxed?: number
          price_built?: number
          price_frame?: number
          price_frame_led?: number
          price_frame_plain?: number
          scale?: string
          sells_boxed?: boolean
          sells_built?: boolean
          sells_framed?: boolean
          slug?: string
          stock?: number
          swatch?: string
          team?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["name"]
          },
        ]
      }
      review_media: {
        Row: {
          id: string
          kind: Database["public"]["Enums"]["review_media_kind"]
          review_id: string
          sort: number
          url: string
        }
        Insert: {
          id?: string
          kind: Database["public"]["Enums"]["review_media_kind"]
          review_id: string
          sort?: number
          url: string
        }
        Update: {
          id?: string
          kind?: Database["public"]["Enums"]["review_media_kind"]
          review_id?: string
          sort?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_media_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      review_products: {
        Row: {
          id: string
          product_id: string
          review_id: string
        }
        Insert: {
          id?: string
          product_id: string
          review_id: string
        }
        Update: {
          id?: string
          product_id?: string
          review_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_products_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          build: string
          featured: boolean
          handle: string
          id: string
          name: string
          order_id: string | null
          product_id: string | null
          quote: string
          rating: number
          sort: number
          source: Database["public"]["Enums"]["review_source"]
          status: Database["public"]["Enums"]["review_status"]
          submitted_at: string | null
          submitter_email: string | null
          upload_token: string | null
        }
        Insert: {
          build: string
          featured?: boolean
          handle: string
          id?: string
          name: string
          order_id?: string | null
          product_id?: string | null
          quote: string
          rating?: number
          sort?: number
          source?: Database["public"]["Enums"]["review_source"]
          status?: Database["public"]["Enums"]["review_status"]
          submitted_at?: string | null
          submitter_email?: string | null
          upload_token?: string | null
        }
        Update: {
          build?: string
          featured?: boolean
          handle?: string
          id?: string
          name?: string
          order_id?: string | null
          product_id?: string | null
          quote?: string
          rating?: number
          sort?: number
          source?: Database["public"]["Enums"]["review_source"]
          status?: Database["public"]["Enums"]["review_status"]
          submitted_at?: string | null
          submitter_email?: string | null
          upload_token?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          bank_account_number: string
          bank_account_title: string
          bank_iban: string
          bank_name: string
          banner: string
          contact_email: string
          currency: string
          easypaisa_number: string
          easypaisa_title: string
          id: boolean
          instagram: string
          jazzcash_number: string
          jazzcash_title: string
          lead_time_framed: string
          lead_time_standard: string
          low_stock_at: number
          meta_pixel_id: string
          store_name: string
          teamhq_cities: string
          teamhq_fee: number
          teamhq_instagram: string
          updated_at: string
          whatsapp: string
        }
        Insert: {
          bank_account_number?: string
          bank_account_title?: string
          bank_iban?: string
          bank_name?: string
          banner?: string
          contact_email?: string
          currency?: string
          easypaisa_number?: string
          easypaisa_title?: string
          id?: boolean
          instagram?: string
          jazzcash_number?: string
          jazzcash_title?: string
          lead_time_framed?: string
          lead_time_standard?: string
          low_stock_at?: number
          meta_pixel_id?: string
          store_name?: string
          teamhq_cities?: string
          teamhq_fee?: number
          teamhq_instagram?: string
          updated_at?: string
          whatsapp?: string
        }
        Update: {
          bank_account_number?: string
          bank_account_title?: string
          bank_iban?: string
          bank_name?: string
          banner?: string
          contact_email?: string
          currency?: string
          easypaisa_number?: string
          easypaisa_title?: string
          id?: boolean
          instagram?: string
          jazzcash_number?: string
          jazzcash_title?: string
          lead_time_framed?: string
          lead_time_standard?: string
          low_stock_at?: number
          meta_pixel_id?: string
          store_name?: string
          teamhq_cities?: string
          teamhq_fee?: number
          teamhq_instagram?: string
          updated_at?: string
          whatsapp?: string
        }
        Relationships: []
      }
    }
    Views: {
      customers: {
        Row: {
          email: string | null
          first_order_at: string | null
          id: string | null
          last_order_at: string | null
          name: string | null
          orders_count: number | null
          phone: string | null
          total_spent: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_coupon_discount: {
        Args: { p_code: string; p_subtotal: number }
        Returns: Json
      }
      attach_payment_session: {
        Args: { p_basket_id: string; p_session_id: string }
        Returns: undefined
      }
      attach_review_media: {
        Args: { p_bucket: string; p_path: string; p_token: string }
        Returns: undefined
      }
      pay_online_start: {
        Args: { p_email: string; p_number: string }
        Returns: Json
      }
      place_order: {
        Args: {
          p_city: string
          p_client_ip?: string
          p_coupon?: string
          p_email: string
          p_fbc?: string
          p_fbp?: string
          p_line1: string
          p_line2: string
          p_lines: Json
          p_name: string
          p_payment_method?: string
          p_attribution?: Json
          p_phone: string
          p_postcode: string
          p_province: string
          p_shipping_method?: string
          p_user_agent?: string
        }
        Returns: Json
      }
      quote_coupon: { Args: { p_code: string; p_lines: Json }; Returns: Json }
      settle_payment: {
        Args: {
          p_amount: number
          p_basket_id: string
          p_event_id: string
          p_event_type: string
          p_gateway_ref: string
          p_status: string
        }
        Returns: Json
      }
      start_payment: { Args: { p_number: string }; Returns: Json }
      submit_review: {
        Args: {
          p_email: string
          p_name: string
          p_order_number: string
          p_quote: string
          p_rating: number
          p_slug: string
        }
        Returns: Json
      }
    }
    Enums: {
      coupon_kind: "percent" | "fixed"
      format_key: "boxed" | "built" | "framed"
      order_source: "storefront" | "manual"
      order_status:
        | "pending_payment"
        | "paid"
        | "in_production"
        | "shipped"
        | "delivered"
        | "cancelled"
        | "refunded"
      product_kind: "model" | "display" | "bundle"
      review_media_kind: "image" | "video"
      review_source: "shop" | "customer"
      review_status: "pending" | "published" | "rejected"
      shipping_method: "standard" | "teamhq"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      coupon_kind: ["percent", "fixed"],
      format_key: ["boxed", "built", "framed"],
      order_source: ["storefront", "manual"],
      order_status: [
        "pending_payment",
        "paid",
        "in_production",
        "shipped",
        "delivered",
        "cancelled",
        "refunded",
      ],
      product_kind: ["model", "display", "bundle"],
      review_media_kind: ["image", "video"],
      review_source: ["shop", "customer"],
      review_status: ["pending", "published", "rejected"],
      shipping_method: ["standard", "teamhq"],
    },
  },
} as const

