<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Linnk_Pro_Extractor {

	/**
	 * Slugs típicos de sistema/sitio que NO suelen ser perfiles de usuario.
	 */
	private static $excluded_slugs = array(
		'inicio',
		'home',
		'index',
		'contacto',
		'contact',
		'nosotros',
		'about',
		'politica-de-privacidad',
		'privacy-policy',
		'terminos',
		'terminos-y-condiciones',
		'terms',
		'sample-page',
		'pagina-ejemplo',
		'tienda',
		'shop',
		'carrito',
		'cart',
		'checkout',
		'finalizar-compra',
		'mi-cuenta',
		'my-account',
		'blog',
		'api',
		'login',
		'register',
		'signup',
		'signin',
		'logout',
		'dashboard',
		'admin',
		'settings',
		'profile',
		'account',
		'pricing',
		'help',
		'support',
		'docs',
		'app',
		'www',
		'linnk',
	);

	/**
	 * Normaliza un slug de WordPress al formato permitido en linnk.pro.
	 */
	public static function normalize_username( $slug ) {
		$clean = strtolower( trim( (string) $slug ) );
		$clean = remove_accents( $clean );
		$clean = preg_replace( '/[^a-z0-9._-]/', '', $clean );
		$clean = trim( $clean, '._-' );
		return substr( $clean, 0, 30 );
	}

	/**
	 * Resumen ligero para mostrar la tabla de páginas rápido (sin convertir imágenes a Base64 todavía).
	 */
	public static function scan_summary( WP_Post $post ) {
		$username = self::normalize_username( $post->post_name ?: $post->post_title );
		$parsed   = self::parse_content( $post );

		$is_system = in_array( $username, self::$excluded_slugs, true )
			|| strlen( $username ) < 3
			|| (int) get_option( 'page_on_front' ) === (int) $post->ID;

		$thumb_url = self::get_preview_thumb( $parsed['avatar_attachment_id'], $parsed['avatar_url'] );
		$bg_thumb  = self::get_preview_thumb( $parsed['bg_attachment_id'], $parsed['bg_url'] );
		$qr_thumb  = self::get_preview_thumb( $parsed['qr_attachment_id'], $parsed['qr_url'] );

		return array(
			'postId'        => (int) $post->ID,
			'slug'          => $username,
			'rawSlug'       => $post->post_name,
			'title'         => wp_strip_all_tags( $post->post_title ),
			'displayName'   => $parsed['display_name'],
			'thumbUrl'      => $thumb_url,
			'hasAvatar'     => ! empty( $thumb_url ),
			'bgThumbUrl'    => $bg_thumb,
			'hasBackground' => ! empty( $bg_thumb ),
			'qrThumbUrl'    => $qr_thumb,
			'hasQr'         => ! empty( $qr_thumb ),
			'linksCount'    => count( $parsed['links'] ),
			'socialsCount'  => count( $parsed['socials'] ),
			'isElementor'   => $parsed['is_elementor'],
			'suggested'     => ! $is_system && ( count( $parsed['links'] ) > 0 || count( $parsed['socials'] ) > 0 || ! empty( $thumb_url ) || ! empty( $bg_thumb ) || ! empty( $qr_thumb ) ),
			'isSystem'      => $is_system,
			'editUrl'       => get_edit_post_link( $post->ID, 'raw' ),
			'viewUrl'       => get_permalink( $post->ID ),
		);
	}

	private static function get_preview_thumb( $attachment_id, $url ) {
		if ( ! empty( $attachment_id ) ) {
			return wp_get_attachment_image_url( $attachment_id, 'thumbnail' ) ?: (string) $url;
		}
		return (string) $url;
	}

	/**
	 * Extracción completa de una página para enviar a /api/admin/import (incluye foto, fondo y QR embebidos).
	 */
	public static function extract_page( WP_Post $post, array $options = array() ) {
		$default_theme   = ! empty( $options['default_theme'] ) ? $options['default_theme'] : 'minimal';
		$button_style    = ! empty( $options['button_style'] ) ? $options['button_style'] : 'rounded';
		$embed_images    = ! isset( $options['embed_images'] ) || (bool) $options['embed_images'];
		$feature_first   = ! isset( $options['feature_first'] ) || (bool) $options['feature_first'];
		$auto_theme_dark = ! isset( $options['auto_theme_dark'] ) || (bool) $options['auto_theme_dark'];

		$username = self::normalize_username( $post->post_name ?: $post->post_title );
		$parsed   = self::parse_content( $post );

		$avatar_url     = '';
		$background_url = '';
		$qr_url         = '';

		if ( $embed_images ) {
			$avatar_url = self::resolve_embedded_image(
				$parsed['avatar_attachment_id'],
				$parsed['avatar_url'],
				'avatar'
			);
			$background_url = self::resolve_embedded_image(
				$parsed['bg_attachment_id'],
				$parsed['bg_url'],
				'background'
			);
			$qr_url = self::resolve_embedded_image(
				$parsed['qr_attachment_id'],
				$parsed['qr_url'],
				'qr'
			);
		} else {
			$avatar_url     = self::resolve_public_url( $parsed['avatar_attachment_id'], $parsed['avatar_url'], 'medium' );
			$background_url = self::resolve_public_url( $parsed['bg_attachment_id'], $parsed['bg_url'], 'large' );
			$qr_url         = self::resolve_public_url( $parsed['qr_attachment_id'], $parsed['qr_url'], 'medium' );
		}

		$theme_id = $default_theme;
		if ( $auto_theme_dark && $parsed['is_dark_bg'] ) {
			$theme_id = 'obsidian';
		}

		$links = $parsed['links'];
		if ( $feature_first && ! empty( $links ) ) {
			$links[0]['featured'] = true;
		}

		return array(
			'username'           => $username,
			'displayName'        => mb_substr( $parsed['display_name'], 0, 60 ),
			'email'              => $parsed['detected_email'] ?: ( $username . '@migrated.linnk.pro' ),
			'bio'                => mb_substr( $parsed['bio'], 0, 200 ),
			'avatarUrl'          => $avatar_url,
			'backgroundImageUrl' => $background_url,
			'qrImageUrl'         => $qr_url,
			'themeId'            => $theme_id,
			'buttonStyle'        => $button_style,
			'socials'            => array_slice( $parsed['socials'], 0, 12 ),
			'links'              => array_slice( $links, 0, 50 ),
		);
	}

	private static function resolve_public_url( $attachment_id, $url, $size ) {
		if ( ! empty( $attachment_id ) ) {
			return wp_get_attachment_image_url( $attachment_id, $size ) ?: (string) $url;
		}
		return (string) $url;
	}

	/**
	 * Parsea _elementor_page_settings, _elementor_data (Elementor + UAE) y HTML fallback.
	 */
	private static function parse_content( WP_Post $post ) {
		$ctx = array(
			'headings'         => array(),
			'texts'            => array(),
			'image_candidates' => array(),
			'seen_image_keys'  => array(),
			'bg_attachment_id' => 0,
			'bg_url'           => '',
			'bg_priority'      => 99,
			'socials'          => array(),
			'links'            => array(),
			'seen_social_keys' => array(),
			'seen_link_urls'   => array(),
			'detected_email'   => '',
			'is_dark_bg'       => false,
			'is_elementor'     => false,
			'page_url'         => untrailingslashit( (string) get_permalink( $post->ID ) ),
			'site_host'        => strtolower( (string) wp_parse_url( home_url(), PHP_URL_HOST ) ),
		);

		// 1. Revisar imagen de fondo a nivel de página en _elementor_page_settings
		$page_settings = get_post_meta( $post->ID, '_elementor_page_settings', true );
		if ( is_array( $page_settings ) ) {
			self::extract_background_from_settings( $page_settings, $ctx, 0 );
			if ( ! empty( $page_settings['background_color'] ) && self::is_dark_hex_color( $page_settings['background_color'] ) ) {
				$ctx['is_dark_bg'] = true;
			}
		}

		// 2. Recorrer árbol JSON de Elementor (_elementor_data)
		$elementor_raw = get_post_meta( $post->ID, '_elementor_data', true );
		if ( ! empty( $elementor_raw ) ) {
			$elements = is_string( $elementor_raw ) ? json_decode( $elementor_raw, true ) : $elementor_raw;
			if ( is_array( $elements ) && ! empty( $elements ) ) {
				$ctx['is_elementor'] = true;
				self::walk_elementor_elements( $elements, $ctx, 0 );
			}
		}

		// 2b. Si aún no se encontró fondo en JSON, revisar el CSS compilado de Elementor (post-{ID}.css)
		if ( empty( $ctx['bg_attachment_id'] ) && empty( $ctx['bg_url'] ) ) {
			self::extract_background_from_elementor_css( $post->ID, $ctx );
		}

		// 3. Complementar / fallback con post_content HTML
		if ( ! empty( $post->post_content ) ) {
			self::extract_from_html( $post->post_content, $ctx );
		}

		if ( $ctx['is_elementor'] && empty( $ctx['links'] ) && empty( $ctx['socials'] ) && class_exists( '\Elementor\Plugin' ) ) {
			try {
				$rendered = \Elementor\Plugin::$instance->frontend->get_builder_content( $post->ID, false );
				if ( ! empty( $rendered ) ) {
					self::extract_from_html( $rendered, $ctx );
				}
			} catch ( \Throwable $e ) {
				// Ignorar si algún widget falla al renderizar en admin
			}
		}

		// 4. Clasificar imágenes candidatas en: avatar y QR
		$classified = self::classify_images( $ctx['image_candidates'], $post, $ctx['bg_attachment_id'], $ctx['bg_url'] );

		// 5. Determinar displayName y bio
		$clean_post_title = self::clean_text( $post->post_title );
		$display_name     = ! empty( $ctx['headings'][0] ) ? $ctx['headings'][0] : $clean_post_title;
		if ( mb_strlen( $display_name ) > 60 || mb_strlen( $display_name ) < 2 ) {
			$display_name = $clean_post_title ?: $post->post_name;
		}

		$bio = '';
		if ( ! empty( $ctx['texts'] ) ) {
			foreach ( $ctx['texts'] as $txt ) {
				if ( $txt !== $display_name && mb_strlen( $txt ) >= 4 ) {
					$bio = $txt;
					break;
				}
			}
		}
		if ( '' === $bio && count( $ctx['headings'] ) > 1 ) {
			foreach ( array_slice( $ctx['headings'], 1 ) as $extra_heading ) {
				if ( $extra_heading !== $display_name && mb_strlen( $extra_heading ) >= 6 ) {
					$bio = $extra_heading;
					break;
				}
			}
		}
		if ( '' === $bio && ! empty( $post->post_excerpt ) ) {
			$bio = self::clean_text( $post->post_excerpt );
		}

		return array(
			'display_name'         => $display_name,
			'bio'                  => $bio,
			'avatar_attachment_id' => $classified['avatar_id'],
			'avatar_url'           => $classified['avatar_url'],
			'bg_attachment_id'     => $ctx['bg_attachment_id'],
			'bg_url'               => $ctx['bg_url'],
			'qr_attachment_id'     => $classified['qr_id'],
			'qr_url'               => $classified['qr_url'],
			'socials'              => $ctx['socials'],
			'links'                => $ctx['links'],
			'detected_email'       => $ctx['detected_email'],
			'is_dark_bg'           => $ctx['is_dark_bg'],
			'is_elementor'         => $ctx['is_elementor'],
		);
	}

	private static function walk_elementor_elements( array $elements, array &$ctx, $depth ) {
		foreach ( $elements as $el ) {
			if ( ! is_array( $el ) ) {
				continue;
			}

			$settings    = isset( $el['settings'] ) && is_array( $el['settings'] ) ? $el['settings'] : array();
			$el_type     = isset( $el['elType'] ) ? (string) $el['elType'] : '';
			$widget_type = isset( $el['widgetType'] ) ? (string) $el['widgetType'] : '';

			// Detectar imagen de fondo y color oscuro en secciones, contenedores y columnas
			if ( in_array( $el_type, array( 'section', 'container', 'column' ), true ) ) {
				$priority = ( 'column' === $el_type ) ? $depth + 3 : $depth + 1;
				self::extract_background_from_settings( $settings, $ctx, $priority );

				if ( $depth <= 1 && ! empty( $settings['background_color'] ) && self::is_dark_hex_color( $settings['background_color'] ) ) {
					$ctx['is_dark_bg'] = true;
				}
			}

			if ( 'widget' === $el_type && '' !== $widget_type ) {
				self::extract_background_from_settings( $settings, $ctx, $depth + 4 );
				self::process_elementor_widget( $widget_type, $settings, $ctx );
			}

			if ( ! empty( $el['elements'] ) && is_array( $el['elements'] ) ) {
				self::walk_elementor_elements( $el['elements'], $ctx, $depth + 1 );
			}
		}
	}

	private static function extract_background_from_settings( array $settings, array &$ctx, $priority ) {
		$keys = array(
			'background_image',
			'background_image_mobile',
			'background_image_tablet',
			'background_overlay_image',
			'background_overlay_image_mobile',
			'background_hover_image',
			'_background_image',
			'_background_image_mobile',
			'_background_image_tablet',
		);

		foreach ( $keys as $key ) {
			if ( ! empty( $settings[ $key ] ) && is_array( $settings[ $key ] ) ) {
				$att_id = ! empty( $settings[ $key ]['id'] ) ? intval( $settings[ $key ]['id'] ) : 0;
				$url    = ! empty( $settings[ $key ]['url'] ) ? trim( (string) $settings[ $key ]['url'] ) : '';
				self::maybe_set_background( $ctx, $att_id, $url, $priority );
			}
		}

		// Slideshow de fondo en Elementor
		if ( ! empty( $settings['background_slideshow_gallery'] ) && is_array( $settings['background_slideshow_gallery'] ) ) {
			$first = reset( $settings['background_slideshow_gallery'] );
			if ( is_array( $first ) ) {
				$att_id = ! empty( $first['id'] ) ? intval( $first['id'] ) : 0;
				$url    = ! empty( $first['url'] ) ? trim( (string) $first['url'] ) : '';
				self::maybe_set_background( $ctx, $att_id, $url, $priority + 1 );
			}
		}
	}

	private static function extract_background_from_elementor_css( $post_id, array &$ctx ) {
		$uploads  = wp_upload_dir();
		$css_path = trailingslashit( $uploads['basedir'] ) . 'elementor/css/post-' . intval( $post_id ) . '.css';
		$css      = '';

		if ( file_exists( $css_path ) && is_readable( $css_path ) ) {
			$css = (string) file_get_contents( $css_path );
		} else {
			$meta_css = get_post_meta( $post_id, '_elementor_css', true );
			if ( is_array( $meta_css ) && ! empty( $meta_css['css'] ) ) {
				$css = (string) $meta_css['css'];
			}
		}

		if ( '' === $css ) {
			return;
		}

		if ( preg_match_all( '/background(?:-image)?\s*:[^;}]*url\(\s*[\'"]?([^\'"\)]+)[\'"]?\s*\)/i', $css, $matches ) ) {
			foreach ( $matches[1] as $bg_src ) {
				$bg_src = trim( html_entity_decode( $bg_src, ENT_QUOTES, 'UTF-8' ) );
				if ( '' !== $bg_src && 0 !== stripos( $bg_src, 'data:' ) ) {
					self::maybe_set_background( $ctx, 0, $bg_src, 4 );
					if ( ! empty( $ctx['bg_url'] ) ) {
						break;
					}
				}
			}
		}
	}

	private static function maybe_set_background( array &$ctx, $attachment_id, $url, $priority ) {
		if ( $attachment_id <= 0 && '' === $url ) {
			return;
		}
		if ( '' !== $url && ( 0 === stripos( $url, 'data:image/svg' ) || preg_match( '/\.svg(\?|$)/i', $url ) ) ) {
			return;
		}
		if ( $priority >= $ctx['bg_priority'] && ( ! empty( $ctx['bg_attachment_id'] ) || ! empty( $ctx['bg_url'] ) ) ) {
			return;
		}

		if ( $attachment_id <= 0 && '' !== $url ) {
			$attachment_id = (int) attachment_url_to_postid( $url );
		}
		if ( $attachment_id > 0 && '' === $url ) {
			$url = wp_get_attachment_image_url( $attachment_id, 'large' ) ?: '';
		}
		if ( $attachment_id <= 0 && '' === $url ) {
			return;
		}

		$ctx['bg_attachment_id'] = (int) $attachment_id;
		$ctx['bg_url']           = (string) $url;
		$ctx['bg_priority']      = (int) $priority;
	}

	private static function process_elementor_widget( $widget_type, array $settings, array &$ctx ) {
		$css_hint = trim(
			(string) ( $settings['_css_classes'] ?? '' ) . ' ' .
			(string) ( $settings['_element_id'] ?? '' ) . ' ' .
			$widget_type
		);

		switch ( $widget_type ) {
			case 'heading':
			case 'uael-fancy-heading':
			case 'uael-dual-color-heading':
				$title = '';
				if ( ! empty( $settings['title'] ) ) {
					$title = self::clean_text( $settings['title'] );
				} elseif ( ! empty( $settings['before_heading_text'] ) || ! empty( $settings['second_heading_text'] ) ) {
					$title = self::clean_text(
						trim(
							( $settings['before_heading_text'] ?? '' ) . ' ' .
							( $settings['second_heading_text'] ?? '' ) . ' ' .
							( $settings['after_heading_text'] ?? '' )
						)
					);
				}
				if ( '' !== $title ) {
					$ctx['headings'][] = $title;
				}
				if ( ! empty( $settings['link']['url'] ) ) {
					self::add_link( $ctx, $title, $settings['link']['url'] );
				}
				break;

			case 'text-editor':
				if ( ! empty( $settings['editor'] ) ) {
					self::extract_from_html( (string) $settings['editor'], $ctx, $css_hint );
					$plain = self::clean_text( $settings['editor'] );
					if ( '' !== $plain ) {
						$ctx['texts'][] = $plain;
					}
				}
				break;

			case 'image':
				$img_id   = ! empty( $settings['image']['id'] ) ? intval( $settings['image']['id'] ) : 0;
				$img_url  = ! empty( $settings['image']['url'] ) ? trim( (string) $settings['image']['url'] ) : '';
				$caption  = ! empty( $settings['caption'] ) ? self::clean_text( $settings['caption'] ) : '';
				$has_link = ! empty( $settings['link']['url'] ) && ( ! isset( $settings['link_to'] ) || 'custom' === $settings['link_to'] );

				self::add_image_candidate(
					$ctx,
					$img_id,
					$img_url,
					array(
						'caption'  => $caption,
						'hint'     => $css_hint,
						'has_link' => $has_link,
						'is_modal' => false,
					)
				);

				if ( $has_link ) {
					if ( '' === $caption && $img_id ) {
						$caption = self::clean_text( get_post_meta( $img_id, '_wp_attachment_image_alt', true ) ?: get_the_title( $img_id ) );
					}
					self::add_link( $ctx, $caption, $settings['link']['url'] );
				}
				break;

			case 'image-box':
			case 'uael-infobox':
				$img_id  = 0;
				$img_url = '';
				if ( ! empty( $settings['image']['id'] ) || ! empty( $settings['image']['url'] ) ) {
					$img_id  = ! empty( $settings['image']['id'] ) ? intval( $settings['image']['id'] ) : 0;
					$img_url = ! empty( $settings['image']['url'] ) ? trim( (string) $settings['image']['url'] ) : '';
				} elseif ( ! empty( $settings['infobox_image']['id'] ) || ! empty( $settings['infobox_image']['url'] ) ) {
					$img_id  = ! empty( $settings['infobox_image']['id'] ) ? intval( $settings['infobox_image']['id'] ) : 0;
					$img_url = ! empty( $settings['infobox_image']['url'] ) ? trim( (string) $settings['infobox_image']['url'] ) : '';
				}

				$title = self::clean_text( $settings['title_text'] ?? ( $settings['infobox_title'] ?? '' ) );
				$desc  = self::clean_text( $settings['description_text'] ?? ( $settings['infobox_description'] ?? '' ) );
				$url   = $settings['link']['url'] ?? ( $settings['infobox_text_link']['url'] ?? '' );

				self::add_image_candidate(
					$ctx,
					$img_id,
					$img_url,
					array(
						'caption'  => trim( $title . ' ' . $desc ),
						'hint'     => $css_hint,
						'has_link' => ! empty( $url ),
						'is_modal' => false,
					)
				);

				if ( ! empty( $url ) ) {
					self::add_link( $ctx, $title, $url, $desc );
				} else {
					if ( '' !== $title ) {
						$ctx['headings'][] = $title;
					}
					if ( '' !== $desc ) {
						$ctx['texts'][] = $desc;
					}
				}
				break;

			case 'uael-modal-popup':
				// UAE Modal Popup se usa muchísimo para mostrar el código QR
				$modal_hint = trim(
					$css_hint . ' ' .
					self::clean_text( $settings['title'] ?? '' ) . ' ' .
					self::clean_text( $settings['btn_text'] ?? '' ) . ' ' .
					self::clean_text( $settings['modal_text'] ?? '' )
				);

				if ( ! empty( $settings['photo']['id'] ) || ! empty( $settings['photo']['url'] ) ) {
					self::add_image_candidate(
						$ctx,
						intval( $settings['photo']['id'] ?? 0 ),
						trim( (string) ( $settings['photo']['url'] ?? '' ) ),
						array(
							'caption'  => $modal_hint,
							'hint'     => $modal_hint,
							'has_link' => false,
							'is_modal' => true,
						)
					);
				}

				if ( ! empty( $settings['ct_content'] ) ) {
					self::extract_from_html( (string) $settings['ct_content'], $ctx, $modal_hint, true );
				}
				if ( ! empty( $settings['content'] ) && is_string( $settings['content'] ) ) {
					self::extract_from_html( (string) $settings['content'], $ctx, $modal_hint, true );
				}
				break;

			case 'icon-box':
				$title = self::clean_text( $settings['title_text'] ?? '' );
				$desc  = self::clean_text( $settings['description_text'] ?? '' );
				$url   = $settings['link']['url'] ?? '';
				if ( ! empty( $url ) ) {
					self::add_link( $ctx, $title, $url, $desc );
				} elseif ( '' !== $desc ) {
					$ctx['texts'][] = $desc;
				}
				break;

			case 'button':
			case 'uael-marketing-button':
				$label = self::clean_text( $settings['text'] ?? ( $settings['desc_text'] ?? '' ) );
				$sub   = isset( $settings['desc_text'] ) && ! empty( $settings['text'] )
					? self::clean_text( $settings['desc_text'] )
					: '';
				$url   = $settings['link']['url'] ?? '';
				if ( ! empty( $url ) ) {
					self::add_link( $ctx, $label, $url, $sub );
				}
				break;

			case 'uael-buttons':
				if ( ! empty( $settings['buttons'] ) && is_array( $settings['buttons'] ) ) {
					foreach ( $settings['buttons'] as $btn ) {
						$label = self::clean_text( $btn['text'] ?? '' );
						$url   = $btn['link']['url'] ?? '';
						if ( ! empty( $url ) ) {
							self::add_link( $ctx, $label, $url );
						}
					}
				}
				break;

			case 'icon-list':
				if ( ! empty( $settings['icon_list'] ) && is_array( $settings['icon_list'] ) ) {
					foreach ( $settings['icon_list'] as $item ) {
						$label = self::clean_text( $item['text'] ?? '' );
						$url   = $item['link']['url'] ?? '';
						if ( ! empty( $url ) ) {
							self::add_link( $ctx, $label, $url );
						}
					}
				}
				break;

			case 'social-icons':
				if ( ! empty( $settings['social_icon_list'] ) && is_array( $settings['social_icon_list'] ) ) {
					foreach ( $settings['social_icon_list'] as $item ) {
						$url = $item['link']['url'] ?? '';
						if ( empty( $url ) ) {
							continue;
						}
						$icon_hint = '';
						if ( ! empty( $item['social_icon']['value'] ) && is_string( $item['social_icon']['value'] ) ) {
							$icon_hint = $item['social_icon']['value'];
						} elseif ( ! empty( $item['social'] ) && is_string( $item['social'] ) ) {
							$icon_hint = $item['social'];
						}
						$platform = self::detect_social_platform( $url, $icon_hint );
						self::add_social( $ctx, $platform, $url );
					}
				}
				break;

			case 'call-to-action':
				if ( ! empty( $settings['bg_image']['id'] ) || ! empty( $settings['bg_image']['url'] ) ) {
					self::maybe_set_background(
						$ctx,
						intval( $settings['bg_image']['id'] ?? 0 ),
						trim( (string) ( $settings['bg_image']['url'] ?? '' ) ),
						5
					);
				}
				$title = self::clean_text( $settings['title'] ?? ( $settings['button'] ?? '' ) );
				$desc  = self::clean_text( $settings['description'] ?? '' );
				$url   = $settings['link']['url'] ?? '';
				if ( ! empty( $url ) ) {
					self::add_link( $ctx, $title, $url, $desc );
				}
				break;

			case 'html':
				if ( ! empty( $settings['html'] ) ) {
					self::extract_from_html( (string) $settings['html'], $ctx, $css_hint );
				}
				break;

			default:
				if ( ! empty( $settings['link']['url'] ) ) {
					$label = self::clean_text(
						$settings['text'] ?? ( $settings['title'] ?? ( $settings['button_text'] ?? '' ) )
					);
					self::add_link( $ctx, $label, $settings['link']['url'] );
				}
				if ( ! empty( $settings['image']['id'] ) || ! empty( $settings['image']['url'] ) ) {
					self::add_image_candidate(
						$ctx,
						intval( $settings['image']['id'] ?? 0 ),
						trim( (string) ( $settings['image']['url'] ?? '' ) ),
						array(
							'caption'  => self::clean_text( $settings['title'] ?? '' ),
							'hint'     => $css_hint,
							'has_link' => ! empty( $settings['link']['url'] ),
							'is_modal' => false,
						)
					);
				}
				break;
		}
	}

	private static function extract_from_html( $html, array &$ctx, $hint = '', $is_modal = false ) {
		if ( trim( $html ) === '' ) {
			return;
		}

		// Detectar background-image en estilos inline
		if ( preg_match_all( '/background(?:-image)?\s*:[^;]*url\(\s*[\'"]?([^\'"\)]+)[\'"]?\s*\)/i', $html, $bg_matches ) ) {
			foreach ( $bg_matches[1] as $bg_src ) {
				$bg_src = trim( html_entity_decode( $bg_src, ENT_QUOTES, 'UTF-8' ) );
				if ( '' !== $bg_src ) {
					self::maybe_set_background( $ctx, 0, $bg_src, 6 );
				}
			}
		}

		if ( ! class_exists( 'DOMDocument' ) ) {
			return;
		}

		$dom      = new DOMDocument();
		$previous = libxml_use_internal_errors( true );
		$dom->loadHTML( '<?xml encoding="utf-8" ?>' . $html, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD );
		libxml_clear_errors();
		libxml_use_internal_errors( $previous );

		// Extraer todas las imágenes <img> como candidatas
		$imgs = $dom->getElementsByTagName( 'img' );
		foreach ( $imgs as $img ) {
			$src = trim( (string) $img->getAttribute( 'src' ) );
			if ( '' === $src || 0 === stripos( $src, 'data:image/svg' ) ) {
				continue;
			}
			$alt     = self::clean_text( $img->getAttribute( 'alt' ) );
			$cls     = trim( (string) $img->getAttribute( 'class' ) . ' ' . (string) $img->getAttribute( 'id' ) );
			$att_id  = (int) attachment_url_to_postid( $src );
			$in_link = $img->parentNode && 'a' === strtolower( (string) $img->parentNode->nodeName );

			self::add_image_candidate(
				$ctx,
				$att_id,
				$src,
				array(
					'caption'  => $alt,
					'hint'     => trim( $hint . ' ' . $cls ),
					'has_link' => $in_link,
					'is_modal' => $is_modal,
				)
			);
		}

		// Extraer enlaces <a>
		$anchors = $dom->getElementsByTagName( 'a' );
		foreach ( $anchors as $a ) {
			$href = trim( (string) $a->getAttribute( 'href' ) );
			if ( '' === $href ) {
				continue;
			}
			$label = self::clean_text( $a->textContent );
			if ( '' === $label ) {
				$label = self::clean_text( $a->getAttribute( 'title' ) ?: $a->getAttribute( 'aria-label' ) );
			}
			self::add_link( $ctx, $label, $href );
		}
	}

	private static function add_image_candidate( array &$ctx, $attachment_id, $url, array $meta = array() ) {
		if ( $attachment_id <= 0 && '' === $url ) {
			return;
		}
		if ( '' !== $url && ( 0 === stripos( $url, 'data:image/svg' ) || preg_match( '/\.svg(\?|$)/i', $url ) ) ) {
			return;
		}

		if ( $attachment_id <= 0 && '' !== $url ) {
			$attachment_id = (int) attachment_url_to_postid( $url );
		}
		if ( $attachment_id > 0 && '' === $url ) {
			$url = wp_get_attachment_image_url( $attachment_id, 'large' ) ?: '';
		}
		if ( $attachment_id <= 0 && '' === $url ) {
			return;
		}

		$dedup_key = $attachment_id > 0 ? 'id:' . $attachment_id : 'url:' . strtolower( $url );
		if ( isset( $ctx['seen_image_keys'][ $dedup_key ] ) ) {
			return;
		}
		$ctx['seen_image_keys'][ $dedup_key ] = true;

		$alt      = '';
		$att_name = '';
		$width    = 0;
		$height   = 0;

		if ( $attachment_id > 0 ) {
			$alt      = self::clean_text( get_post_meta( $attachment_id, '_wp_attachment_image_alt', true ) );
			$att_name = self::clean_text( get_the_title( $attachment_id ) );
			$img_meta = wp_get_attachment_metadata( $attachment_id );
			if ( is_array( $img_meta ) ) {
				$width  = intval( $img_meta['width'] ?? 0 );
				$height = intval( $img_meta['height'] ?? 0 );
			}
		}

		$filename = basename( (string) wp_parse_url( $url, PHP_URL_PATH ) );
		$search   = strtolower(
			remove_accents(
				trim(
					$filename . ' ' .
					$alt . ' ' .
					$att_name . ' ' .
					( $meta['caption'] ?? '' ) . ' ' .
					( $meta['hint'] ?? '' )
				)
			)
		);

		$is_explicit_qr = (bool) preg_match( '/(^|[^a-z0-9])(qr|qrcode|codigo[\s_-]*qr|escanea|scan)([^a-z0-9]|$)/i', $search )
			|| strpos( $search, 'qrcode' ) !== false
			|| strpos( $search, 'qr-' ) !== false
			|| strpos( $search, '_qr' ) !== false
			|| strpos( $search, '-qr' ) !== false
			|| ! empty( $meta['is_modal'] );

		$is_square = ( $width > 0 && $height > 0 )
			? ( ( $width / $height ) >= 0.85 && ( $width / $height ) <= 1.15 )
			: false;

		$ctx['image_candidates'][] = array(
			'attachment_id'  => (int) $attachment_id,
			'url'            => (string) $url,
			'has_link'       => ! empty( $meta['has_link'] ),
			'is_modal'       => ! empty( $meta['is_modal'] ),
			'is_explicit_qr' => $is_explicit_qr,
			'is_square'      => $is_square,
		);
	}

	/**
	 * Clasifica las imágenes recolectadas en: Foto de perfil (avatar) e Imagen de QR.
	 */
	private static function classify_images( array $candidates, WP_Post $post, $bg_id, $bg_url ) {
		$avatar_id  = 0;
		$avatar_url = '';
		$qr_id      = 0;
		$qr_url     = '';

		// Excluir la imagen de fondo para no duplicarla como avatar o QR
		$filtered = array();
		foreach ( $candidates as $c ) {
			$same_bg = ( $bg_id > 0 && $c['attachment_id'] === $bg_id )
				|| ( '' !== $bg_url && strtolower( $c['url'] ) === strtolower( $bg_url ) );
			if ( ! $same_bg ) {
				$filtered[] = $c;
			}
		}

		// 1. Buscar QR explícito (por nombre de archivo, alt, clase CSS o estar dentro de un modal)
		$qr_index = -1;
		foreach ( $filtered as $idx => $c ) {
			if ( $c['is_explicit_qr'] ) {
				$qr_index = $idx;
				$qr_id    = $c['attachment_id'];
				$qr_url   = $c['url'];
				break;
			}
		}

		// 2. Elegir Avatar: primera imagen que NO sea el QR explícito
		$avatar_index = -1;
		foreach ( $filtered as $idx => $c ) {
			if ( $idx === $qr_index ) {
				continue;
			}
			$avatar_index = $idx;
			$avatar_id    = $c['attachment_id'];
			$avatar_url   = $c['url'];
			break;
		}

		// Fallback de avatar: Imagen destacada de WordPress
		if ( 0 === $avatar_id && '' === $avatar_url ) {
			$thumb_id = get_post_thumbnail_id( $post->ID );
			if ( $thumb_id && (int) $thumb_id !== (int) $bg_id && (int) $thumb_id !== (int) $qr_id ) {
				$avatar_id  = (int) $thumb_id;
				$avatar_url = wp_get_attachment_image_url( $thumb_id, 'large' ) ?: '';
			}
		}

		// 3. Si aún no hay QR explícito, buscar otra imagen distinta al avatar (priorizando última imagen cuadrada sin enlace)
		if ( 0 === $qr_id && '' === $qr_url && count( $filtered ) >= 2 ) {
			$remaining = array();
			foreach ( $filtered as $idx => $c ) {
				if ( $idx === $avatar_index ) {
					continue;
				}
				$remaining[] = $c;
			}

			// Primero: última imagen cuadrada sin enlace externo
			for ( $i = count( $remaining ) - 1; $i >= 0; $i-- ) {
				if ( $remaining[ $i ]['is_square'] && ! $remaining[ $i ]['has_link'] ) {
					$qr_id  = $remaining[ $i ]['attachment_id'];
					$qr_url = $remaining[ $i ]['url'];
					break;
				}
			}

			// Segundo: última imagen sin enlace externo (muchos QRs no tienen metadatos de tamaño en WP o son rectangulares con texto "Escanéame")
			if ( 0 === $qr_id && '' === $qr_url ) {
				for ( $i = count( $remaining ) - 1; $i >= 0; $i-- ) {
					if ( ! $remaining[ $i ]['has_link'] ) {
						$qr_id  = $remaining[ $i ]['attachment_id'];
						$qr_url = $remaining[ $i ]['url'];
						break;
					}
				}
			}
		}

		return array(
			'avatar_id'  => $avatar_id,
			'avatar_url' => $avatar_url,
			'qr_id'      => $qr_id,
			'qr_url'     => $qr_url,
		);
	}

	private static function normalize_url( $raw ) {
		$url = trim( html_entity_decode( (string) $raw, ENT_QUOTES, 'UTF-8' ) );
		if ( '' === $url || '#' === $url[0] ) {
			return '';
		}
		if ( preg_match( '/^(javascript|data|vbscript):/i', $url ) ) {
			return '';
		}
		if ( preg_match( '/^(https?|mailto|tel):/i', $url ) ) {
			return $url;
		}
		if ( 0 === strpos( $url, '//' ) ) {
			return 'https:' . $url;
		}
		if ( 0 === strpos( $url, '/' ) ) {
			return '';
		}
		if ( strpos( $url, '.' ) !== false && strpos( $url, ' ' ) === false ) {
			return 'https://' . $url;
		}
		return '';
	}

	private static function add_social( array &$ctx, $platform, $raw_url ) {
		$url = self::normalize_url( $raw_url );
		if ( '' === $url ) {
			return;
		}
		if ( 0 === stripos( $url, 'mailto:' ) && '' === $ctx['detected_email'] ) {
			$mail = trim( substr( $url, 7 ) );
			$mail = explode( '?', $mail )[0];
			if ( is_email( $mail ) ) {
				$ctx['detected_email'] = strtolower( $mail );
			}
		}

		$key = $platform . '|' . strtolower( untrailingslashit( $url ) );
		if ( isset( $ctx['seen_social_keys'][ $key ] ) ) {
			return;
		}
		$ctx['seen_social_keys'][ $key ] = true;
		$ctx['socials'][]                = array(
			'platform' => $platform,
			'url'      => $url,
		);
	}

	private static function add_link( array &$ctx, $label, $raw_url, $subtitle = '' ) {
		$url = self::normalize_url( $raw_url );
		if ( '' === $url ) {
			return;
		}

		$normalized_check = strtolower( untrailingslashit( $url ) );
		if ( '' !== $ctx['page_url'] && $normalized_check === strtolower( $ctx['page_url'] ) ) {
			return;
		}
		if ( strpos( $normalized_check, '/wp-admin' ) !== false || strpos( $normalized_check, '/wp-login' ) !== false ) {
			return;
		}

		if ( 0 === stripos( $url, 'mailto:' ) && '' === $ctx['detected_email'] ) {
			$mail = trim( substr( $url, 7 ) );
			$mail = explode( '?', $mail )[0];
			if ( is_email( $mail ) ) {
				$ctx['detected_email'] = strtolower( $mail );
			}
		}

		if ( isset( $ctx['seen_link_urls'][ $normalized_check ] ) ) {
			return;
		}
		$ctx['seen_link_urls'][ $normalized_check ] = true;

		$clean_label = self::clean_text( $label );
		if ( '' === $clean_label ) {
			$clean_label = self::infer_label_from_url( $url );
		}

		$ctx['links'][] = array(
			'title'    => mb_substr( $clean_label, 0, 80 ),
			'url'      => mb_substr( $url, 0, 500 ),
			'subtitle' => mb_substr( self::clean_text( $subtitle ), 0, 120 ),
			'icon'     => self::infer_emoji( $url, $clean_label ),
			'featured' => false,
			'active'   => true,
		);
	}

	private static function detect_social_platform( $url, $icon_hint = '' ) {
		$haystack = strtolower( $url . ' ' . $icon_hint );
		if ( strpos( $haystack, 'instagram' ) !== false ) {
			return 'instagram';
		}
		if ( strpos( $haystack, 'tiktok' ) !== false ) {
			return 'tiktok';
		}
		if ( strpos( $haystack, 'youtube' ) !== false || strpos( $haystack, 'youtu.be' ) !== false ) {
			return 'youtube';
		}
		if ( strpos( $haystack, 'wa.me' ) !== false || strpos( $haystack, 'whatsapp' ) !== false ) {
			return 'whatsapp';
		}
		if ( strpos( $haystack, 'linkedin' ) !== false ) {
			return 'linkedin';
		}
		if ( strpos( $haystack, 'github' ) !== false ) {
			return 'github';
		}
		if ( strpos( $haystack, 'twitter' ) !== false || preg_match( '#https?://(www\.)?x\.com#i', $url ) ) {
			return 'twitter';
		}
		if ( 0 === stripos( $url, 'mailto:' ) || strpos( $haystack, 'envelope' ) !== false || strpos( $haystack, 'mail' ) !== false ) {
			return 'email';
		}
		return 'website';
	}

	private static function infer_label_from_url( $url ) {
		if ( 0 === stripos( $url, 'mailto:' ) ) {
			return 'Enviar correo';
		}
		if ( 0 === stripos( $url, 'tel:' ) ) {
			return 'Llamar';
		}
		$host = strtolower( (string) wp_parse_url( $url, PHP_URL_HOST ) );
		$host = preg_replace( '/^www\./', '', $host );
		$map  = array(
			'instagram.com'    => 'Instagram',
			'facebook.com'     => 'Facebook',
			'fb.com'           => 'Facebook',
			'tiktok.com'       => 'TikTok',
			'youtube.com'      => 'YouTube',
			'youtu.be'         => 'YouTube',
			'wa.me'            => 'WhatsApp',
			'api.whatsapp.com' => 'WhatsApp',
			'linkedin.com'     => 'LinkedIn',
			'x.com'            => 'X / Twitter',
			'twitter.com'      => 'X / Twitter',
			'github.com'       => 'GitHub',
			'spotify.com'      => 'Spotify',
			'open.spotify.com' => 'Spotify',
			'maps.google.com'  => 'Ubicación',
			'goo.gl'           => 'Enlace',
		);
		return isset( $map[ $host ] ) ? $map[ $host ] : ( $host ?: 'Visitar enlace' );
	}

	private static function infer_emoji( $url, $label ) {
		$h = strtolower( $url . ' ' . $label );
		if ( strpos( $h, 'wa.me' ) !== false || strpos( $h, 'whatsapp' ) !== false ) {
			return '💬';
		}
		if ( strpos( $h, 'instagram' ) !== false ) {
			return '📸';
		}
		if ( strpos( $h, 'youtube' ) !== false || strpos( $h, 'youtu.be' ) !== false || strpos( $h, 'video' ) !== false ) {
			return '🎥';
		}
		if ( strpos( $h, 'tiktok' ) !== false || strpos( $h, 'spotify' ) !== false || strpos( $h, 'music' ) !== false || strpos( $h, 'música' ) !== false ) {
			return '🎵';
		}
		if ( strpos( $h, 'tienda' ) !== false || strpos( $h, 'shop' ) !== false || strpos( $h, 'catálogo' ) !== false || strpos( $h, 'catalogo' ) !== false || strpos( $h, 'compr' ) !== false ) {
			return '🛍️';
		}
		if ( strpos( $h, 'maps' ) !== false || strpos( $h, 'ubicaci' ) !== false || strpos( $h, 'direcci' ) !== false ) {
			return '📍';
		}
		if ( 0 === stripos( $url, 'mailto:' ) || strpos( $h, 'correo' ) !== false || strpos( $h, 'email' ) !== false ) {
			return '💌';
		}
		if ( 0 === stripos( $url, 'tel:' ) || strpos( $h, 'llamar' ) !== false || strpos( $h, 'teléfono' ) !== false || strpos( $h, 'telefono' ) !== false ) {
			return '📞';
		}
		if ( strpos( $h, 'agenda' ) !== false || strpos( $h, 'cita' ) !== false || strpos( $h, 'cal.com' ) !== false || strpos( $h, 'calendly' ) !== false ) {
			return '📅';
		}
		if ( strpos( $h, 'linkedin' ) !== false || strpos( $h, 'portafolio' ) !== false || strpos( $h, 'portfolio' ) !== false ) {
			return '💼';
		}
		if ( strpos( $h, 'facebook' ) !== false || strpos( $h, 'web' ) !== false || strpos( $h, 'sitio' ) !== false ) {
			return '🌐';
		}
		return '🔗';
	}

	/**
	 * Lee y embebe una imagen en Base64 según su rol:
	 * - 'avatar':     recorte cuadrado 256x256 JPEG (84%)
	 * - 'background': proporcional máx. 1080px JPEG (78%)
	 * - 'qr':         proporcional máx. 420px PNG (nítido para escaneo)
	 */
	private static function resolve_embedded_image( $attachment_id, $url, $kind ) {
		if ( $attachment_id <= 0 && '' === trim( (string) $url ) ) {
			return '';
		}

		$binary = '';

		// 1. Leer archivo local desde attachment_id
		if ( $attachment_id > 0 ) {
			$file_path = get_attached_file( $attachment_id );
			if ( $file_path && file_exists( $file_path ) && is_readable( $file_path ) ) {
				$binary = (string) file_get_contents( $file_path );
			}
		}

		// 2. Mapear URL local de wp-content/uploads a disco
		if ( '' === $binary && '' !== $url ) {
			$uploads = wp_upload_dir();
			if ( ! empty( $uploads['baseurl'] ) && 0 === strpos( $url, $uploads['baseurl'] ) ) {
				$rel       = ltrim( substr( $url, strlen( $uploads['baseurl'] ) ), '/' );
				$file_path = trailingslashit( $uploads['basedir'] ) . $rel;
				if ( file_exists( $file_path ) && is_readable( $file_path ) ) {
					$binary = (string) file_get_contents( $file_path );
				}
			}
		}

		// 3. Descargar si es URL externa
		if ( '' === $binary && '' !== $url && preg_match( '#^https?://#i', $url ) ) {
			$res = wp_remote_get( $url, array( 'timeout' => 12 ) );
			if ( ! is_wp_error( $res ) && 200 === wp_remote_retrieve_response_code( $res ) ) {
				$binary = (string) wp_remote_retrieve_body( $res );
			}
		}

		if ( '' === $binary ) {
			return preg_match( '#^https?://#i', (string) $url ) ? (string) $url : '';
		}

		// Redimensionar con GD según el tipo de imagen
		if ( function_exists( 'imagecreatefromstring' ) && function_exists( 'imagecreatetruecolor' ) ) {
			$src = @imagecreatefromstring( $binary );
			if ( $src ) {
				$w = imagesx( $src );
				$h = imagesy( $src );

				if ( 'avatar' === $kind && function_exists( 'imagejpeg' ) ) {
					$min   = min( $w, $h );
					$sx    = (int) floor( ( $w - $min ) / 2 );
					$sy    = (int) floor( ( $h - $min ) / 2 );
					$size  = 256;
					$dst   = imagecreatetruecolor( $size, $size );
					$white = imagecolorallocate( $dst, 255, 255, 255 );
					imagefill( $dst, 0, 0, $white );
					imagecopyresampled( $dst, $src, 0, 0, $sx, $sy, $size, $size, $min, $min );

					ob_start();
					imagejpeg( $dst, null, 84 );
					$bytes = ob_get_clean();
					imagedestroy( $src );
					imagedestroy( $dst );

					if ( ! empty( $bytes ) ) {
						return 'data:image/jpeg;base64,' . base64_encode( $bytes );
					}
				} elseif ( 'background' === $kind && function_exists( 'imagejpeg' ) ) {
					$max_dim = 900;
					$scale   = min( 1, $max_dim / max( 1, max( $w, $h ) ) );
					$nw      = max( 1, (int) round( $w * $scale ) );
					$nh      = max( 1, (int) round( $h * $scale ) );
					$dst     = imagecreatetruecolor( $nw, $nh );
					$dark    = imagecolorallocate( $dst, 15, 23, 42 );
					imagefill( $dst, 0, 0, $dark );
					imagecopyresampled( $dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h );

					ob_start();
					imagejpeg( $dst, null, 74 );
					$bytes = ob_get_clean();
					imagedestroy( $src );
					imagedestroy( $dst );

					if ( ! empty( $bytes ) ) {
						return 'data:image/jpeg;base64,' . base64_encode( $bytes );
					}
				} elseif ( 'qr' === $kind && function_exists( 'imagepng' ) ) {
					$max_dim = 420;
					$scale   = min( 1, $max_dim / max( 1, max( $w, $h ) ) );
					$nw      = max( 1, (int) round( $w * $scale ) );
					$nh      = max( 1, (int) round( $h * $scale ) );
					$dst     = imagecreatetruecolor( $nw, $nh );
					$white   = imagecolorallocate( $dst, 255, 255, 255 );
					imagefill( $dst, 0, 0, $white );
					imagecopyresampled( $dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h );

					ob_start();
					imagepng( $dst, null, 6 );
					$bytes = ob_get_clean();
					imagedestroy( $src );
					imagedestroy( $dst );

					if ( ! empty( $bytes ) ) {
						return 'data:image/png;base64,' . base64_encode( $bytes );
					}
				} else {
					imagedestroy( $src );
				}
			}
		}

		// Fallback sin GD
		$max_raw = ( 'avatar' === $kind ) ? 350000 : 1000000;
		if ( strlen( $binary ) <= $max_raw ) {
			$info = @getimagesizefromstring( $binary );
			if ( ! empty( $info['mime'] ) && in_array( $info['mime'], array( 'image/jpeg', 'image/png', 'image/webp', 'image/gif' ), true ) ) {
				return 'data:' . $info['mime'] . ';base64,' . base64_encode( $binary );
			}
		}

		return preg_match( '#^https?://#i', (string) $url ) ? (string) $url : '';
	}

	private static function is_dark_hex_color( $color ) {
		$hex = ltrim( trim( (string) $color ), '#' );
		if ( 3 === strlen( $hex ) ) {
			$hex = $hex[0] . $hex[0] . $hex[1] . $hex[1] . $hex[2] . $hex[2];
		}
		if ( ! preg_match( '/^[0-9a-fA-F]{6}$/', $hex ) ) {
			return false;
		}
		$r         = hexdec( substr( $hex, 0, 2 ) );
		$g         = hexdec( substr( $hex, 2, 2 ) );
		$b         = hexdec( substr( $hex, 4, 2 ) );
		$luminance = ( 0.299 * $r ) + ( 0.587 * $g ) + ( 0.114 * $b );
		return $luminance < 75;
	}

	private static function clean_text( $raw ) {
		$text = html_entity_decode( wp_strip_all_tags( (string) $raw ), ENT_QUOTES, 'UTF-8' );
		$text = preg_replace( '/\s+/u', ' ', $text );
		return trim( (string) $text );
	}
}
